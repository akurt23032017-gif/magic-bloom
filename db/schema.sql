-- Magic Bloom - Neon Postgres Schema
-- Idempotent (tekrar çalıştırılabilir) migration

-- Oyuncu profilleri
CREATE TABLE IF NOT EXISTS players (
  id            TEXT PRIMARY KEY,
  player_name   TEXT NOT NULL DEFAULT 'Oyuncu',
  email         TEXT,
  level         INTEGER NOT NULL DEFAULT 1,
  stars         INTEGER NOT NULL DEFAULT 0,
  gems          INTEGER NOT NULL DEFAULT 0,
  coins         INTEGER NOT NULL DEFAULT 0,
  total_score   BIGINT  NOT NULL DEFAULT 0,
  games_played  INTEGER NOT NULL DEFAULT 0,
  language      TEXT    NOT NULL DEFAULT 'tr',
  active_pet_id TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Mevcut tablolara yeni kolonlar (idempotent)
ALTER TABLE players ADD COLUMN IF NOT EXISTS email TEXT;

-- Global leaderboard (her bölüm bitişinde satır eklenir)
CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id          BIGSERIAL PRIMARY KEY,
  player_id   TEXT NOT NULL,
  player_name TEXT NOT NULL DEFAULT 'Oyuncu',
  score       INTEGER NOT NULL,
  level       INTEGER NOT NULL,
  stars       INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_score ON leaderboard_entries (score DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_player ON leaderboard_entries (player_id);

-- Bölüm bazlı en yüksek skorlar
CREATE TABLE IF NOT EXISTS level_scores (
  player_id  TEXT    NOT NULL,
  level_id   INTEGER NOT NULL,
  best_score INTEGER NOT NULL DEFAULT 0,
  best_stars INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (player_id, level_id)
);

-- AI kullanım logu (maliyet takibi ve analiz)
CREATE TABLE IF NOT EXISTS ai_usage (
  id          BIGSERIAL PRIMARY KEY,
  player_id   TEXT NOT NULL,
  type        TEXT NOT NULL,
  model       TEXT NOT NULL,
  language    TEXT NOT NULL DEFAULT 'tr',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_player ON ai_usage (player_id);

-- Hız sınırı (rate limit) sayaçları
-- key: örn. "ai_token:<ip>" veya "ai_call:<playerId>"
CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT PRIMARY KEY,
  count        INTEGER NOT NULL DEFAULT 0,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits (window_start);

-- Günlül ödül / günlük aktivite takibi
CREATE TABLE IF NOT EXISTS daily_activity (
  player_id    TEXT NOT NULL,
  activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
  claimed      BOOLEAN NOT NULL DEFAULT FALSE,
  claimed_at   TIMESTAMPTZ,
  PRIMARY KEY (player_id, activity_date)
);
