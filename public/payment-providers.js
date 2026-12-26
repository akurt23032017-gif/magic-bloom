/**
 * Magic Bloom — tek ödeme sağlayıcısı yapılandırması (statik / public).
 * URL'si boş sağlayıcı otomatik devre dışı kalır; gerçek ürün linki girildiğinde açılır.
 * Ürünler Pocketsflow / Shopier / Kelviq / Gumroad panellerinde oluşturulmuştur.
 */
window.MAGIC_BLOOM_PAYMENT_CONFIG = {
  canonicalUrl: 'https://magicbloom.arcaniaai.com',
  legalAgreementUrl: 'https://legal.israagency.com/sponsor-agreement.html',
  webhookBaseUrl: 'https://pay.israagency.com',
  agreementVersion: '1.1',
  agreementUrl: '/sponsor-agreement.html',
  sponsorUrl: '/sponsor.html',
  sponsors: [
  {
    "id": "pocketsflow",
    "label": "Pocketsflow",
    "url": "https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b1d4b5f08653a581e970f2b"
  },
  {
    "id": "shopier",
    "label": "Shopier",
    "url": "https://www.shopier.com/54699935"
  },
  {
    "id": "kelviq",
    "label": "Kelviq",
    "url": "https://www.kelviq.com/buy/8a8f5f6a-e0ff-4921-8c79-65f7c9186f77/?enabled=sponsor-magic-bloom&plan_identifier=sponsor-magic-bloom&charge_period=ONE_TIME"
  },
  {
    "id": "gumroad",
    "label": "Gumroad",
    "url": ""
  }
],
  products: {
  "sponsor": {
    "pocketsflow": "https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b1d4b5f08653a581e970f2b",
    "shopier": "https://www.shopier.com/54699935",
    "kelviq": "https://www.kelviq.com/buy/8a8f5f6a-e0ff-4921-8c79-65f7c9186f77/?enabled=sponsor-magic-bloom&plan_identifier=sponsor-magic-bloom&charge_period=ONE_TIME",
    "gumroad": ""
  },
  "plus_monthly": {
    "pocketsflow": "https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b2fe781cbb4c0f4689ecb01",
    "shopier": "https://www.shopier.com/54699936",
    "kelviq": "https://www.kelviq.com/buy/a9ce4c91-8613-4ef9-b942-8c414619afce/?enabled=plus_monthly-magic-bloom&plan_identifier=plus_monthly-magic-bloom&charge_period=MONTHLY",
    "gumroad": ""
  },
  "plus_yearly": {
    "pocketsflow": "https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b2fe7a9cbb4c0f4689ed45b",
    "shopier": "https://www.shopier.com/54699937",
    "kelviq": "https://www.kelviq.com/buy/22dd9bb9-faca-4356-adda-ed4b552eeb7c/?enabled=plus_yearly-magic-bloom&plan_identifier=plus_yearly-magic-bloom&charge_period=YEARLY",
    "gumroad": ""
  },
  "gems_small": {
    "pocketsflow": "https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b2fe7a9cbb4c0f4689ed46f",
    "shopier": "https://www.shopier.com/54699939",
    "kelviq": "https://www.kelviq.com/buy/ddd518ea-3ddc-4802-a3ab-b6b4728ff167/?enabled=gems_100-magic-bloom&plan_identifier=gems_100-magic-bloom&charge_period=ONE_TIME",
    "gumroad": "https://arcanian6.gumroad.com/l/tvbfqo"
  },
  "gems_medium": {
    "pocketsflow": "https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b2fe7a9cbb4c0f4689ed4b4",
    "shopier": "https://www.shopier.com/54699940",
    "kelviq": "https://www.kelviq.com/buy/2cd99586-5b96-4e18-be35-074df622997d/?enabled=gems_350-magic-bloom&plan_identifier=gems_350-magic-bloom&charge_period=ONE_TIME",
    "gumroad": "https://arcanian6.gumroad.com/l/hcvlwr"
  },
  "gems_large": {
    "pocketsflow": "https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b2fe7aacbb4c0f4689ed50d",
    "shopier": "https://www.shopier.com/54699941",
    "kelviq": "https://www.kelviq.com/buy/54e399bb-5ac8-4184-817e-044ef22d3c40/?enabled=gems_900-magic-bloom&plan_identifier=gems_900-magic-bloom&charge_period=ONE_TIME",
    "gumroad": "https://arcanian6.gumroad.com/l/ehrpxl"
  }
}
};
