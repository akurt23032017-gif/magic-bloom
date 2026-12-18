/**
 * Magic Bloom — native monetization (Google AdMob + Google Play / App Store).
 *
 * On the web the game keeps its existing demo/free behaviour. On Android/iOS
 * this module uses AdMob for rewarded hint ads and RevenueCat (Play Billing +
 * StoreKit) for gem packs, ad removal and Magic Bloom Plus.
 *
 * Product SKUs match the existing payments backend catalogue in
 * src/functions/payments.ts so both stores grant the same rewards.
 */

import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { LOG_LEVEL, PRODUCT_CATEGORY, Purchases } from '@revenuecat/purchases-capacitor';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
const platform = () => Capacitor.getPlatform();
export const isNative = () => platform() === 'ios' || platform() === 'android';

export interface Product {
  id: string;
  sku: string;
  gems: number;
  coins: number;
  kind: 'consumable' | 'non_consumable' | 'subscription';
}

export const PRODUCTS: Product[] = [
  { id: 'gems_small', sku: 'gems_100', gems: 100, coins: 500, kind: 'consumable' },
  { id: 'gems_medium', sku: 'gems_350', gems: 350, coins: 1500, kind: 'consumable' },
  { id: 'gems_large', sku: 'gems_900', gems: 900, coins: 4000, kind: 'consumable' },
  { id: 'remove_ads', sku: 'magic_bloom_ad_free', gems: 0, coins: 0, kind: 'non_consumable' },
  { id: 'plus_monthly', sku: 'magic_bloom_plus_monthly', gems: 100, coins: 1000, kind: 'subscription' },
  { id: 'plus_yearly', sku: 'magic_bloom_plus_yearly', gems: 1500, coins: 15000, kind: 'subscription' },
];

export interface PurchaseResult {
  ok: boolean;
  productId: string;
  cancelled?: boolean;
  gems?: number;
  coins?: number;
  plus?: boolean;
  adFree?: boolean;
  error?: string;
}

const TEST_REWARD_ID = platform() === 'ios'
  ? 'ca-app-pub-3940256099942544/1712485313'
  : 'ca-app-pub-3940256099942544/5224354917';

function rewardUnit(): string {
  if (env.VITE_ADMOB_TEST_MODE !== 'false') return TEST_REWARD_ID;
  return env.VITE_ADMOB_REWARD_ID || TEST_REWARD_ID;
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([promise, new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);
}

class NativeStore {
  private adsReady = false;
  private billingReady = false;
  private initialized = false;
  private entitlementMap: Record<string, string> = {};
  adFree = false;
  plus = false;
  consentGranted = false;

  async init(): Promise<void> {
    if (this.initialized || !isNative()) return;
    this.initialized = true;
    try {
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
        info = await AdMob.showConsentForm();
      }
      this.consentGranted = info.canRequestAds;
      if (this.consentGranted) await AdMob.initialize();
    } catch {
      this.consentGranted = false;
    }
    const key = platform() === 'ios' ? env.VITE_REVENUECAT_APPLE_KEY : env.VITE_REVENUECAT_GOOGLE_KEY;
    if (key) {
      try {
        await Purchases.setLogLevel({ level: LOG_LEVEL.INFO });
        await Purchases.configure({ apiKey: key });
        try { this.entitlementMap = JSON.parse(env.VITE_RC_ENTITLEMENT_MAP || '{}'); } catch { this.entitlementMap = {}; }
        this.billingReady = true;
        await this.syncEntitlements();
      } catch {
        this.billingReady = false;
      }
    }
  }

  private async syncEntitlements(): Promise<void> {
    if (!this.billingReady) return;
    try {
      const { customerInfo } = await Purchases.getCustomerInfo();
      const active = Object.keys(customerInfo.entitlements.active)
        .map((e) => this.entitlementMap[e] ?? e);
      this.adFree = active.includes('remove_ads') || active.some((a) => a.startsWith('plus_'));
      this.plus = active.some((a) => a.startsWith('plus_'));
    } catch { /* offline: keep local state */ }
  }

  /** Rewarded video before giving an AI hint. Returns false if skipped/failed. */
  async watchRewardedHint(): Promise<boolean> {
    if (!isNative()) return true; // web: keep existing free flow
    if (this.plus || this.adFree) return true;
    await this.init();
    if (!this.consentGranted) return false;
    try {
      const adId = rewardUnit();
      await AdMob.prepareRewardVideoAd({ adId });
      const earned = await withTimeout(new Promise<boolean>((resolve) => {
        let settled = false;
        const done = (v: boolean) => { if (!settled) { settled = true; resolve(v); } };
        void AdMob.addListener(RewardAdPluginEvents.Rewarded, () => done(true));
        void AdMob.addListener(RewardAdPluginEvents.Dismissed, () => done(false));
      }), 90_000, false);
      if (!earned) return false;
      await AdMob.showRewardVideoAd({ adId });
      return true;
    } catch {
      return false;
    }
  }

  async buy(productId: string): Promise<PurchaseResult> {
    if (!isNative()) {
      return { ok: false, productId, error: 'WEB_DEMO' };
    }
    await this.init();
    if (!this.billingReady) return { ok: false, productId, error: 'STORE_UNAVAILABLE' };
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return { ok: false, productId, error: 'UNKNOWN_PRODUCT' };
    try {
      let { products } = await Purchases.getProducts({
        productIdentifiers: [product.sku],
        type: product.kind === 'subscription' ? PRODUCT_CATEGORY.SUBSCRIPTION : PRODUCT_CATEGORY.NON_SUBSCRIPTION,
      });
      if (!products.length) {
        ({ products } = await Purchases.getProducts({ productIdentifiers: [product.sku] }));
      }
      const storeProduct = products[0];
      if (!storeProduct) return { ok: false, productId, error: 'PRODUCT_NOT_FOUND' };
      await Purchases.purchaseStoreProduct({ product: storeProduct });
      if (productId === 'remove_ads') this.adFree = true;
      if (productId.startsWith('plus_')) { this.plus = true; this.adFree = true; }
      return {
        ok: true,
        productId,
        gems: product.gems,
        coins: product.coins,
        plus: this.plus,
        adFree: this.adFree,
      };
    } catch (e) {
      const message = e instanceof Error ? e.message : 'PURCHASE_FAILED';
      if (/cancel/i.test(message)) return { ok: false, productId, cancelled: true };
      return { ok: false, productId, error: message };
    }
  }

  async restore(): Promise<string[]> {
    if (!isNative() || !this.billingReady) return [];
    try {
      const { customerInfo } = await Purchases.restorePurchases();
      const ids = Object.keys(customerInfo.entitlements.active)
        .map((e) => this.entitlementMap[e] ?? e);
      await this.syncEntitlements();
      return ids;
    } catch { return []; }
  }
}

export const nativeStore = new NativeStore();
