/**
 * Magic Bloom — ödeme sağlayıcısı istemci yapılandırması.
 *
 * Kaynak: /payment-providers.js (index.html'de yüklenir). Böylece hem statik
 * sponsor sayfası hem React uygulaması aynı URL listesini kullanır.
 */

export type PaymentProviderId = 'pocketsflow' | 'shopier' | 'kelviq' | 'gumroad';

export interface SponsorProvider {
  id: PaymentProviderId;
  label: string;
  url: string;
  enabled: boolean;
}

interface PaymentConfig {
  agreementVersion?: string;
  agreementUrl?: string;
  sponsorUrl?: string;
  sponsors?: Array<{ id: string; label: string; url: string }>;
  products?: Record<string, Partial<Record<PaymentProviderId, string>>>;
}

declare global {
  interface Window {
    MAGIC_BLOOM_PAYMENT_CONFIG?: PaymentConfig;
  }
}

export const PROVIDER_IDS: PaymentProviderId[] = [
  'pocketsflow',
  'shopier',
  'kelviq',
  'gumroad',
];

function config(): PaymentConfig {
  if (typeof window === 'undefined') return {};
  return window.MAGIC_BLOOM_PAYMENT_CONFIG || {};
}

/** Sponsorluk ödeme sayfasında kullanılabilecek sağlayıcılar. */
export function getSponsorProviders(): SponsorProvider[] {
  const cfg = config();
  return PROVIDER_IDS.map((id) => {
    const item = cfg.sponsors?.find((s) => s.id === id);
    const url = item?.url?.trim() || '';
    return {
      id,
      label: item?.label || id.charAt(0).toUpperCase() + id.slice(1),
      url,
      enabled: Boolean(url),
    };
  });
}

/** Ürün + sağlayıcı için doğrudan checkout URL'si (tanımlı değilse null). */
export function getProductCheckoutUrl(
  productId: string,
  provider: PaymentProviderId
): string | null {
  const url = config().products?.[productId]?.[provider]?.trim();
  return url || null;
}

/** Ürün için yapılandırılmış tüm sağlayıcılar. */
export function getProvidersForProduct(productId: string): SponsorProvider[] {
  return getSponsorProviders().map((p) => ({
    ...p,
    url: getProductCheckoutUrl(productId, p.id) || '',
    enabled: Boolean(getProductCheckoutUrl(productId, p.id)),
  }));
}
