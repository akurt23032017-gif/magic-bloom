import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X, Gem, Coins, Crown, Sparkles, Check, Loader2, Zap, KeyRound } from 'lucide-react';
import {
  fetchProducts,
  fetchSubscriptionStatus,
  startCheckout,
  redeemCode,
  type Product,
  type SubscriptionStatus,
} from '../api/payments';
import { sounds } from '../audio';
import {
  getSponsorProviders,
  type PaymentProviderId,
  type SponsorProvider,
} from '../config/paymentProviders';

interface PremiumModalProps {
  open: boolean;
  language: string;
  onClose: () => void;
  /** Satın alma sonrası ödül verilecek callback */
  onReward: (gems: number, coins: number) => void;
  /** Mağaza'dan belirli bir ürünle açıldığında ödeme adımını hazırlar */
  initialProductId?: string | null;
}

const TEXT = {
  tr: {
    title: 'Magic Bloom Plus',
    subtitle: 'Reklamsız oyna, sınırsız AI ipucu al',
    gems: 'Gemler',
    coins: 'Altın',
    subscribe: 'Abone Ol',
    buy: 'Satın Al',
    currentPlan: 'Mevcut plan',
    free: 'Ücretsiz',
    plus: 'Plus (Aktif)',
    redeem: 'Kod Kullan',
    redeemPlaceholder: 'Kodu gir',
    redeemBtn: 'Kullan',
    redeemOk: 'Kod başarıyla kullanıldı!',
    redeemFail: 'Kod geçersiz',
    checkoutPending: 'Ödeme talebiniz alındı. Onaylandıktan sonra premium aktif olacak.',
    unlimitedAi: 'Sınırsız AI ipucu',
    noAds: 'Reklamsız oynama',
    bonusGems: 'Ayda +1.500 gem',
    cancel: 'Vazgeç',
    secure: 'Güvenli ödeme',
    chooseProvider: 'Ödeme sağlayıcısı seçin',
    noProvider: 'Henüz yapılandırılmış ödeme sağlayıcısı yok.',
    awaitingVerification: 'Ödeme alındıktan sonra ödül sağlayıcı onayıyla otomatik aktifleşir.',
  },
  en: {
    title: 'Magic Bloom Plus',
    subtitle: 'Play ad-free, get unlimited AI hints',
    gems: 'Gems',
    coins: 'Coins',
    subscribe: 'Subscribe',
    buy: 'Buy',
    currentPlan: 'Current plan',
    free: 'Free',
    plus: 'Plus (Active)',
    redeem: 'Redeem Code',
    redeemPlaceholder: 'Enter code',
    redeemBtn: 'Redeem',
    redeemOk: 'Code redeemed successfully!',
    redeemFail: 'Invalid code',
    checkoutPending: 'Payment request received. Premium will activate after approval.',
    unlimitedAi: 'Unlimited AI hints',
    noAds: 'Ad-free play',
    bonusGems: '+1,500 gems monthly',
    cancel: 'Cancel',
    secure: 'Secure payment',
    chooseProvider: 'Choose a payment provider',
    noProvider: 'No payment provider is configured yet.',
    awaitingVerification: 'Rewards activate automatically after the provider confirms your payment.',
  },
};

export const PremiumModal: React.FC<PremiumModalProps> = ({
  open,
  language,
  onClose,
  onReward,
  initialProductId,
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyProduct, setBusyProduct] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const providers: SponsorProvider[] = getSponsorProviders();
  const [selectedProvider, setSelectedProvider] = useState<PaymentProviderId>(
    () => providers.find((p) => p.enabled)?.id || 'pocketsflow'
  );
  const enabledProviders = providers.filter((p) => p.enabled);

  const lang = language === 'tr' ? 'tr' : 'en';
  const t = TEXT[lang];

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    Promise.all([fetchProducts(), fetchSubscriptionStatus()])
      .then(([p, s]) => {
        setProducts(p);
        setStatus(s);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  const isPlus = status?.tier === 'plus';

  const handleBuy = async (product: Product) => {
    setBusyProduct(product.id);
    setNotice(null);
    try {
      const result = await startCheckout(product.id, selectedProvider);
      if (!result) {
        setNotice(t.redeemFail);
        return;
      }

      if (result.mode === 'manual') {
        setNotice(t.checkoutPending);
        return;
      }

      // Pocketsflow / Shopier / Kelviq / Gumroad / Stripe yönlendirmesi
      if (result.url) {
        // Dönüşte doğrulama için ürün + sağlayıcı + oturum anahtarını sakla
        sessionStorage.setItem('magic_bloom_purchase_product', product.id);
        sessionStorage.setItem('magic_bloom_purchase_provider', result.provider || selectedProvider);
        if (result.checkoutToken) {
          sessionStorage.setItem('magic_bloom_checkout_ref', result.checkoutToken);
        }
        window.location.assign(result.url);
        return;
      }

      // Paddle: transaction id ile doğrula
      if (result.mode === 'paddle' && result.transactionId) {
        const verify = await verifyAndReward(result.transactionId, product);
        if (verify) setNotice(t.redeemOk);
      }
    } catch (err) {
      const msg = (err as Error).message || '';
      setNotice(
        msg.includes('401')
          ? lang === 'tr' ? 'Ödeme için giriş yapmalısın' : 'Sign in to purchase'
          : msg || t.redeemFail
      );
    } finally {
      setBusyProduct(null);
    }
  };

  const verifyAndReward = async (
    providerRef: string,
    product: Product,
    provider = 'paddle'
  ) => {
    const { verifyPurchase } = await import('../api/payments');
    const res = await verifyPurchase(providerRef, product.id, provider);
    if (res?.ok) {
      onReward(res.gems ?? product.gems, res.coins ?? product.coins);
      const s = await fetchSubscriptionStatus();
      setStatus(s);
    }
    return res?.ok;
  };

  const handleRedeem = async () => {
    if (!code.trim()) return;
    setRedeeming(true);
    const res = await redeemCode(code.trim());
    setRedeeming(false);
    if (res.ok) {
      setNotice(t.redeemOk);
      setCode('');
      onReward(res.gems ?? 0, res.coins ?? 0);
      const s = await fetchSubscriptionStatus();
      setStatus(s);
    } else {
      setNotice(res.error || t.redeemFail);
    }
  };

  const gemPacks = products.filter((p) => p.kind === 'consumable');
  const subs = products.filter((p) => p.kind === 'subscription');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', damping: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#FFD700]/30 bg-gradient-to-b from-[#3B1470] to-[#1E0640] p-5 shadow-2xl"
      >
        {/* Header */}
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-xl font-bold text-[#FFD700]">
              <Crown size={22} className="text-[#FFD700]" /> {t.title}
            </h3>
            <p className="mt-0.5 text-xs text-[#FDF4FF]/60">{t.subtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Plus özellikleri */}
        <div className="mb-4 rounded-2xl border border-[#FFD700]/25 bg-[#FFD700]/5 p-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-[#FFD700]/70">
            Plus avantajları
          </p>
          <div className="space-y-1.5">
            {[
              { icon: Sparkles, text: t.unlimitedAi },
              { icon: Zap, text: t.noAds },
              { icon: Gem, text: t.bonusGems },
            ].map(({ icon: Icon, text }) => (
              <p key={text} className="flex items-center gap-2 text-xs text-[#FDF4FF]/85">
                <Icon size={14} className="text-[#4ADE80]" />
                {text}
              </p>
            ))}
          </div>
        </div>

        {notice && (
          <p className="mb-3 rounded-xl bg-white/10 px-3 py-2 text-center text-xs text-[#FDF4FF]">
            {notice}
          </p>
        )}

        {/* Ödeme sağlayıcısı seçimi (Pocketsflow / Shopier / Kelviq / Gumroad) */}
        <div className="mb-4">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-[#FDF4FF]/45">
            {t.chooseProvider}
          </p>
          {enabledProviders.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {enabledProviders.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { sounds.playTap(); setSelectedProvider(p.id); }}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                    selectedProvider === p.id
                      ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                      : 'border-white/15 bg-white/5 text-[#FDF4FF]/70 hover:border-[#FFD700]/50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#FDF4FF]/60">{t.noProvider}</p>
          )}
          <p className="mt-2 text-[10px] text-[#FDF4FF]/45">{t.awaitingVerification}</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="animate-spin text-[#FFD700]" />
          </div>
        ) : (
          <>
            {/* Abonelikler */}
            {subs.length > 0 && (
              <div className="mb-4 space-y-2">
                {subs.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleBuy(p)}
                    disabled={busyProduct === p.id || isPlus}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                      p.id === 'plus_yearly'
                        ? 'border-[#4ADE80]/50 bg-gradient-to-r from-[#4ADE80]/15 to-transparent'
                        : 'border-[#9B59B6]/40 bg-white/5'
                    } ${isPlus ? 'opacity-60' : 'hover:scale-[1.02]'}`}
                  >
                    <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-[#FFD700] to-[#FF8C00]">
                      <Crown size={20} className="text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-[#FDF4FF]">{p.name}</p>
                      <p className="text-[11px] text-[#FDF4FF]/55">{p.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-black text-[#FFD700]">
                        ${(p.priceCents / 100).toFixed(2)}
                      </p>
                      {p.badge && (
                        <span className="rounded bg-[#4ADE80]/25 px-1.5 py-0.5 text-[9px] font-bold text-[#4ADE80]">
                          {p.badge}
                        </span>
                      )}
                    </div>
                    {busyProduct === p.id && (
                      <Loader2 size={16} className="animate-spin text-[#FFD700]" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Gem paketleri */}
            <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-[#FDF4FF]/45">
              {t.gems}
            </p>
            <div className="mb-4 grid grid-cols-3 gap-2">
              {gemPacks.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleBuy(p)}
                  disabled={busyProduct === p.id}
                  className="relative flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 p-3 transition-all hover:scale-105 hover:border-[#9B59B6]/50 disabled:opacity-50"
                >
                  {p.badge && (
                    <span className="absolute -top-2 rounded-full bg-[#FFD700] px-2 py-0.5 text-[9px] font-black text-[#2A0A5E]">
                      {p.badge}
                    </span>
                  )}
                  <Gem size={22} className="text-[#7afac0]" />
                  <p className="mt-1 text-base font-black text-white">{p.gems}</p>
                  <p className="text-[9px] text-[#FDF4FF]/50">+{p.coins} 🪙</p>
                  <p className="mt-1 text-xs font-bold text-[#FFD700]">
                    ${(p.priceCents / 100).toFixed(2)}
                  </p>
                </button>
              ))}
            </div>

            {/* Kod kullan (havale/EFT sonrası) */}
            <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#FDF4FF]/45">
                <KeyRound size={12} /> {t.redeem}
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder={t.redeemPlaceholder}
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs uppercase tracking-wider text-white outline-none focus:border-[#9B59B6]"
                />
                <button
                  onClick={handleRedeem}
                  disabled={redeeming || !code.trim()}
                  className="flex-none rounded-xl bg-gradient-to-r from-[#6B2FA0] to-[#9B59B6] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {redeeming ? <Loader2 size={14} className="animate-spin" /> : t.redeemBtn}
                </button>
              </div>
            </div>
          </>
        )}

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
          <p className="text-[10px] text-[#FDF4FF]/40">
            {t.currentPlan}:{' '}
            <span className={isPlus ? 'font-bold text-[#4ADE80]' : 'text-[#FDF4FF]/60'}>
              {isPlus ? t.plus : t.free}
            </span>
          </p>
          <p className="text-[10px] text-[#FDF4FF]/40">🔒 {t.secure}</p>
        </div>
      </motion.div>
    </motion.div>
  );
};
