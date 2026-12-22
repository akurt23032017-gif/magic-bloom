/**
 * Magic Bloom — tek ödeme sağlayıcısı yapılandırması (statik / public).
 *
 * Hem sponsor ödeme sayfası (sponsor.html + sponsor.js) hem de React uygulaması
 * (src/config/paymentProviders.ts) bu dosyayı okur. Böylece 4 sağlayıcının
 * ürün/checkout bağlantıları tek yerden yönetilir.
 *
 * Boş bırakılan URL'li sağlayıcı otomatik olarak devre dışı kalır; dashboard
 * üzerinden ürün bağlantısı alındığında buraya eklemek yeterlidir.
 */
window.MAGIC_BLOOM_PAYMENT_CONFIG = {
  agreementVersion: '1.1',
  agreementUrl: '/sponsor-agreement.html',
  sponsorUrl: '/sponsor.html',
  sponsors: [
    {
      id: 'pocketsflow',
      label: 'Pocketsflow',
      url: 'https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b1d4b5f08653a581e970f2b',
    },
    {
      id: 'shopier',
      label: 'Shopier',
      url: '', // Shopier ürün bağlantısı dashboard'dan alınıp buraya yazılacak
    },
    {
      id: 'kelviq',
      label: 'Kelviq',
      url: 'https://www.kelviq.com/buy/94f4a345-559c-4fcc-9bea-73423d5d6748/?enabled=sponsorluk-magic-bloom&plan_identifier=sponsorluk-magic-bloom&charge_period=ONE_TIME',
    },
    {
      id: 'gumroad',
      label: 'Gumroad',
      url: 'https://arcanian6.gumroad.com/l/wfowcl',
    },
  ],
  // Ürün bazlı checkout bağlantıları (Plus abonelikleri ve gem paketleri).
  // Dashboard ürün linkleri alındıkça ilgili alanlar doldurulur; boşsa
  // backend /checkout uç noktası kullanılır.
  products: {
    plus_monthly: {
      pocketsflow: '',
      shopier: '',
      kelviq: '',
      gumroad: '',
    },
    plus_yearly: {
      pocketsflow: '',
      shopier: '',
      kelviq: '',
      gumroad: '',
    },
    gems_small: {
      pocketsflow: '',
      shopier: '',
      kelviq: '',
      gumroad: '',
    },
    gems_medium: {
      pocketsflow: '',
      shopier: '',
      kelviq: '',
      gumroad: '',
    },
    gems_large: {
      pocketsflow: '',
      shopier: '',
      kelviq: '',
      gumroad: '',
    },
  },
};
