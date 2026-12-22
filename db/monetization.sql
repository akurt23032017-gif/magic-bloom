-- Magic Bloom - Monetization şeması
-- Abonelikler, satın alımlar ve AI kotaları

-- Kullanıcı abonelik durumu
CREATE TABLE IF NOT EXISTS subscriptions (
  user_id         TEXT PRIMARY KEY,
  tier            TEXT NOT NULL DEFAULT 'free',  -- free | plus
  status          TEXT NOT NULL DEFAULT 'active', -- active | cancelled | expired
  provider        TEXT,                          -- pocketsflow | shopier | kelviq | gumroad | paddle | stripe | play | manual
  provider_ref    TEXT,                          -- sağlayıcı işlem/özelleme ID'si
  plan_id         TEXT,                          -- örn. magic_bloom_plus_monthly
  current_period_end TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Satın alma geçmişi (denetim + tekrar oynama kontrolü)
CREATE TABLE IF NOT EXISTS purchases (
  id              BIGSERIAL PRIMARY KEY,
  user_id         TEXT NOT NULL,
  product_id      TEXT NOT NULL,   -- gem paketi veya abonelik planı
  kind            TEXT NOT NULL,   -- consumable | subscription
  amount_gems     INTEGER NOT NULL DEFAULT 0,
  amount_coins    INTEGER NOT NULL DEFAULT 0,
  price_cents     INTEGER NOT NULL DEFAULT 0,
  currency        TEXT NOT NULL DEFAULT 'USD',
  provider        TEXT NOT NULL,
  provider_ref    TEXT,
  status          TEXT NOT NULL DEFAULT 'completed', -- pending | completed | failed | refunded
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_purchases_user ON purchases (user_id, created_at DESC);
-- Aynı sağlayıcı işlemi iki kez işlenmesin
CREATE UNIQUE INDEX IF NOT EXISTS idx_purchases_provider_ref
  ON purchases (provider, provider_ref) WHERE provider_ref IS NOT NULL;

-- AI kullanım kotaları (abonelik durumuna göre limitler)
CREATE TABLE IF NOT EXISTS ai_quotas (
  user_id          TEXT PRIMARY KEY,
  hourly_limit     INTEGER NOT NULL DEFAULT 30,
  daily_limit      INTEGER NOT NULL DEFAULT 120,
  unlimited        BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Manuel ödeme (havale/EFT) sonrası tek kullanımlık premium kodları
CREATE TABLE IF NOT EXISTS redeem_codes (
  id          BIGSERIAL PRIMARY KEY,
  code_hash   TEXT NOT NULL UNIQUE,   -- sha256(code)
  product_id  TEXT NOT NULL,
  created_by  TEXT,
  used_by     TEXT,
  used_at     TIMESTAMPTZ,
  expires_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_redeem_codes_hash ON redeem_codes (code_hash);

-- Ödeme sağlayıcı webhook olayları (idempotent işleme)
CREATE TABLE IF NOT EXISTS payment_webhooks (
  id              BIGSERIAL PRIMARY KEY,
  provider        TEXT NOT NULL,
  event_id        TEXT NOT NULL,
  event_type      TEXT NOT NULL,
  payload         TEXT,
  processed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_webhooks_event
  ON payment_webhooks (provider, event_id);

-- Bekleyen ödeme oturumları (hosted checkout: Pocketsflow / Shopier / Kelviq / Gumroad)
-- Dönüş sayfası kanıt değildir; yalnızca doğrulanmış webhook bu kaydı tamamlar.
CREATE TABLE IF NOT EXISTS pending_checkouts (
  token           TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL,
  product_id      TEXT NOT NULL,
  provider        TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending', -- pending | completed | cancelled | expired
  provider_ref    TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_pending_checkouts_user ON pending_checkouts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pending_checkouts_provider_ref ON pending_checkouts (provider, provider_ref);

-- Sponsorluk sözleşmesi dijital onay kayıtları (ödeme kanıtı değil)
CREATE TABLE IF NOT EXISTS sponsor_agreements (
  id                BIGSERIAL PRIMARY KEY,
  user_id           TEXT,
  provider          TEXT NOT NULL,
  agreement_version TEXT NOT NULL,
  accepted_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  provider_ref      TEXT,
  status            TEXT NOT NULL DEFAULT 'pending' -- pending | verified | cancelled
);

CREATE INDEX IF NOT EXISTS idx_sponsor_agreements_user ON sponsor_agreements (user_id, accepted_at DESC);
