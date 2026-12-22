import { getAuthToken } from './auth';
import type { PaymentProviderId } from '../config/paymentProviders';

/**
 * Ödeme istemcisi - sağlayıcıdan bağımsız.
 *
 * Backend ödeme akışını yönetir; frontend sadece "checkout başlat" der ve
 * sonucu bekler. Sağlayıcı değişse (Paddle -> Stripe -> Play) frontend
 * değişmez.
 */

const PAYMENTS_API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_PAYMENTS_API_URL ||
  "https://br-restless-meadow-bh6zjg1p-payments.compute.c-10.eu-central-1.aws.neon.tech";

export interface Product {
  id: string;
  name: string;
  description: string;
  kind: "consumable" | "subscription";
  gems: number;
  coins: number;
  priceCents: number;
  currency: string;
  providerProductId: string;
  badge?: string;
}

export interface SubscriptionStatus {
  tier: "free" | "plus";
  status: string;
  currentPeriodEnd: string | null;
  planId: string | null;
  aiQuota: {
    hourly: number;
    daily: number;
    unlimited: boolean;
  };
}

export interface CheckoutResult {
  mode: "redirect" | "paddle" | "stripe" | "manual";
  provider?: PaymentProviderId | "paddle" | "stripe" | "manual";
  url?: string;
  sessionId?: string;
  transactionId?: string;
  checkoutToken?: string;
  purchaseId?: number;
  product: Product;
  message?: string;
}

async function authHeaders(): Promise<Record<string, string> | null> {
  const token = await getAuthToken();
  if (!token) return null;
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

/** Ürün kataloğunu backend'den al */
export async function fetchProducts(): Promise<Product[]> {
  try {
    const res = await fetch(`${PAYMENTS_API_BASE}/products`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.products) ? data.products : [];
  } catch {
    return [];
  }
}

/** Abonelik durumu */
export async function fetchSubscriptionStatus(): Promise<SubscriptionStatus | null> {
  try {
    const headers = await authHeaders();
    if (!headers) return null;
    const res = await fetch(`${PAYMENTS_API_BASE}/status`, { headers });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Ödeme başlatır.
 * - stripe/paddle: yönlendirme URL'si döner, tarayıcı oraya gider
 * - manual: ödeme talebi oluşturulur, admin onayı beklenir
 */
export async function startCheckout(
  productId: string,
  provider?: PaymentProviderId
): Promise<CheckoutResult | null> {
  try {
    const headers = await authHeaders();
    if (!headers) throw new Error('401: Ödeme için giriş yapmalısın');
    const res = await fetch(`${PAYMENTS_API_BASE}/checkout`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ productId, provider }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Ödeme başlatılamadı (${res.status})`);
    }
    return await res.json();
  } catch (e) {
    throw e;
  }
}

/**
 * Satın alımı doğrular ve ödülleri (gem/coin) verir.
 * Ödeme sağlayıcısından dönüşte veya sayfa yenilendiğinde çağrılır.
 */
export async function verifyPurchase(
  providerRef: string,
  productId: string,
  provider?: string
): Promise<{ ok: boolean; gems?: number; coins?: number; tier?: string; error?: string; alreadyProcessed?: boolean } | null> {
  try {
    const headers = await authHeaders();
    if (!headers) return null;
    const res = await fetch(`${PAYMENTS_API_BASE}/verify`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ providerRef, productId, provider }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** Manuel ödeme (havale/EFT) sonrası tek kullanımlık kodu kullan */
export async function redeemCode(code: string): Promise<{
  ok: boolean;
  error?: string;
  gems?: number;
  coins?: number;
  tier?: string;
}> {
  const headers = await authHeaders();
  if (!headers) return { ok: false, error: 'Giriş gerekli' };
  try {
    const res = await fetch(`${PAYMENTS_API_BASE}/redeem`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'Kod kullanılamadı' };
    return data;
  } catch {
    return { ok: false, error: 'Bağlantı hatası' };
  }
}

/** Ödeme dönüş URL'sinden sonuç parametrelerini okur */
export function readCheckoutResult(): {
  status: 'success' | 'cancel' | null;
  sessionId: string | null;
  provider: string | null;
  checkoutRef: string | null;
} {
  const params = new URLSearchParams(window.location.search);
  const purchase = params.get('purchase');
  const provider = params.get('provider');
  const checkoutRef = params.get('checkout_ref');
  const session =
    params.get('session_id') ||
    params.get('tx_id') ||
    params.get('transaction_id') ||
    params.get('payment_id') ||
    params.get('order_id');

  // URL'den parametreleri temizle
  if (purchase || session || checkoutRef) {
    params.delete('purchase');
    params.delete('session_id');
    params.delete('tx_id');
    params.delete('transaction_id');
    params.delete('payment_id');
    params.delete('order_id');
    params.delete('provider');
    params.delete('checkout_ref');
    const qs = params.toString();
    window.history.replaceState(
      {},
      '',
      window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash
    );
  }

  return {
    status: purchase === 'success' ? 'success' : purchase === 'cancel' ? 'cancel' : null,
    sessionId: session,
    provider,
    checkoutRef,
  };
}
