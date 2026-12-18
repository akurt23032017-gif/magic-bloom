import { Hono } from "hono";
import { Pool } from "pg";
import { attachDatabasePool } from "@neon/functions";
import { getSecret, issueToken } from "./shared/auth";
import { consume, getClientIp } from "./shared/rateLimit";
import { verifyAuthToken } from "./shared/jwt";

// Neon Postgres üzerinde çalışan oyun verisi API'si.
// Oyuncu profilleri, global leaderboard ve bölüm skorları burada yönetilir.

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
});
attachDatabasePool(pool);

const app = new Hono();

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

app.options("*", (c) => c.body(null, 204, corsHeaders));

// Güvenlik limitleri
const MAX_TOKEN_ISSUES_PER_IP = 20; // IP başına saatlik token alma
const MAX_TOKEN_ISSUES_PER_USER = 30; // kullanıcı hesabı başına saatlik token alma
const MAX_TOKEN_ISSUES_PER_USER_PLUS = 200; // premium (Plus) hesap başına saatlik token
const MAX_SCORE_SUBMITS_PER_MINUTE = 10; // dakika başına skor gönderimi

/**
 * Kısa ömürlü AI erişim token'ı üretir (60 saniye geçerli).
 * Gizli anahtar yalnızca sunucuda kalır; tarayıcıya sadece imzalı token verilir.
 *
 * GÜVENLİK: Neon Auth JWT'si zorunludur. AI kotaları gerçek kullanıcı hesabına
 * bağlanır, böylece biri sahte playerId göndererek kotasını aşamaz.
 */
app.post("/ai-token", async (c) => {
  // --- 1. Gerçek kullanıcı kimliği doğrulama ---
  const user = await verifyAuthToken(c.req.raw);
  if (!user) {
    return c.json(
      { error: "Giriş gerekli. Lütfen önce oturum açın." },
      401,
      corsHeaders
    );
  }
  const playerId = user.userId;
  const ip = getClientIp(c.req.raw);

  try {
    // IP başına hız sınırı
    const ipLimit = await consume(
      pool,
      `ai_token_ip:${ip}`,
      MAX_TOKEN_ISSUES_PER_IP,
      3600
    );
    if (!ipLimit.allowed) {
      return c.json(
        { error: "Çok fazla istek gönderildi. Lütfen bekleyin." },
        429,
        { ...corsHeaders, "Retry-After": String(ipLimit.retryAfterSeconds) }
      );
    }
  } catch (e) {
    console.error("token rate limit failed:", (e as Error).message);
    return c.json({ error: "İstek kontrol edilemedi" }, 500, corsHeaders);
  }

  try {
    // Premium (Plus) kullanıcılar daha yüksek limite sahiptir
    const { rows: quotaRows } = await pool.query(
      `SELECT unlimited FROM ai_quotas WHERE user_id = $1`,
      [playerId]
    );
    const isPlus = quotaRows[0]?.unlimited === true;
    const tokenLimit = isPlus ? MAX_TOKEN_ISSUES_PER_USER_PLUS : MAX_TOKEN_ISSUES_PER_USER;

    // Kullanıcı (hesap) başına hız sınırı
    const playerLimit = await consume(
      pool,
      `ai_token_user:${playerId}`,
      tokenLimit,
      3600
    );
    if (!playerLimit.allowed) {
      return c.json(
        { error: "AI kullanım limitine ulaşıldı." },
        429,
        { ...corsHeaders, "Retry-After": String(playerLimit.retryAfterSeconds) }
      );
    }

    const secret = getSecret();
    const token = issueToken(playerId, secret);

    return c.json(
      { token, expiresIn: 60, playerId },
      200,
      { ...corsHeaders, "Cache-Control": "no-store" }
    );
  } catch (e) {
    console.error("token issue failed:", (e as Error).message);
    return c.json({ error: "Token üretilemedi" }, 500, corsHeaders);
  }
});

/** Sağlık kontrolü */
app.get("/health", (c) =>
  c.json({ status: "ok", service: "game-api" }, 200, corsHeaders)
);

/**
 * Oyuncu profilini kaydet/güncelle (upsert).
 * Body: { id, playerName, level, stars, gems, coins, totalScore, gamesPlayed, language, activePetId }
 */
app.post("/player", async (c) => {
  const user = await verifyAuthToken(c.req.raw);
  if (!user) {
    return c.json(
      { error: "Giriş gerekli. Lütfen önce oturum açın." },
      401,
      corsHeaders
    );
  }

  const b = await c.req.json().catch(() => ({}));
  const id = user.userId;

  try {
    const { rows } = await pool.query(
      `INSERT INTO players
         (id, player_name, email, level, stars, gems, coins, total_score, games_played, language, active_pet_id, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, NOW())
       ON CONFLICT (id) DO UPDATE SET
         player_name   = EXCLUDED.player_name,
         email         = EXCLUDED.email,
         level         = GREATEST(players.level, EXCLUDED.level),
         stars         = EXCLUDED.stars,
         gems          = EXCLUDED.gems,
         coins         = EXCLUDED.coins,
         total_score   = GREATEST(players.total_score, EXCLUDED.total_score),
         games_played  = EXCLUDED.games_played,
         language      = EXCLUDED.language,
         active_pet_id = EXCLUDED.active_pet_id,
         updated_at    = NOW()
       RETURNING *`,
      [
        id,
        user.name.slice(0, 24) || "Oyuncu",
        user.email.slice(0, 120),
        Number(b.level) || 1,
        Number(b.stars) || 0,
        Number(b.gems) || 0,
        Number(b.coins) || 0,
        Number(b.totalScore) || 0,
        Number(b.gamesPlayed) || 0,
        String(b.language || "tr").slice(0, 5),
        b.activePetId ? String(b.activePetId).slice(0, 40) : null,
      ]
    );
    return c.json({ player: rows[0] }, 200, corsHeaders);
  } catch (e) {
    console.error("player upsert failed:", (e as Error).message);
    return c.json({ error: "Oyuncu kaydedilemedi" }, 500, corsHeaders);
  }
});

/**
 * Global leaderboard - en yüksek skorlar.
 * Query: ?limit=10
 */
app.get("/leaderboard", async (c) => {
  const limit = Math.min(100, Math.max(1, Number(c.req.query("limit")) || 10));
  try {
    const { rows } = await pool.query(
      `SELECT id, player_id, player_name, score, level, stars, created_at
         FROM leaderboard_entries
        WHERE score > 0
        ORDER BY score DESC, created_at ASC
        LIMIT $1`,
      [limit]
    );
    return c.json({ entries: rows }, 200, corsHeaders);
  } catch (e) {
    console.error("leaderboard fetch failed:", (e as Error).message);
    return c.json({ entries: [], error: "Sıralama alınamadı" }, 200, corsHeaders);
  }
});

/**
 * Skor gönder (bölüm bitince çağrılır).
 * Body: { playerId, playerName, score, level, stars }
 */
app.post("/score", async (c) => {
  // Giriş zorunlu: skorlar gerçek hesaplara bağlanır
  const user = await verifyAuthToken(c.req.raw);
  if (!user) {
    return c.json(
      { error: "Giriş gerekli. Lütfen önce oturum açın." },
      401,
      corsHeaders
    );
  }

  const b = await c.req.json().catch(() => ({}));
  const playerId = user.userId;
  const score = Number(b.score) || 0;
  if (score <= 0) {
    return c.json({ error: "score gerekli" }, 400, corsHeaders);
  }
  // İsim sunucu tarafında JWT'den alınır (istemci sahte isim gönderemez)
  const playerName = user.name.slice(0, 24) || "Oyuncu";
  const level = Number(b.level) || 1;
  const stars = Number(b.stars) || 0;

  // Hız sınırı: dakikada en fazla 10 skor gönderimi (bot/spam koruması)
  try {
    const ip = getClientIp(c.req.raw);
    const limit = await consume(
      pool,
      `score_submit:${ip}`,
      MAX_SCORE_SUBMITS_PER_MINUTE,
      60
    );
    if (!limit.allowed) {
      return c.json(
        { error: "Çok fazla skor gönderildi." },
        429,
        { ...corsHeaders, "Retry-After": String(limit.retryAfterSeconds) }
      );
    }
  } catch (e) {
    console.error("score rate limit failed:", (e as Error).message);
    return c.json({ error: "İstek kontrol edilemedi" }, 500, corsHeaders);
  }

  try {
    // Leaderboard kaydı
    const { rows } = await pool.query(
      `INSERT INTO leaderboard_entries (player_id, player_name, score, level, stars)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [playerId, playerName, score, level, stars]
    );

    // Bölüm bazlı en yüksek skor
    await pool.query(
      `INSERT INTO level_scores (player_id, level_id, best_score, best_stars, updated_at)
       VALUES ($1,$2,$3,$4,NOW())
       ON CONFLICT (player_id, level_id) DO UPDATE SET
         best_score = GREATEST(level_scores.best_score, EXCLUDED.best_score),
         best_stars = GREATEST(level_scores.best_stars, EXCLUDED.best_stars),
         updated_at = NOW()`,
      [playerId, level, score, stars]
    );

    // Oyuncunun toplam skorunu güncelle
    await pool.query(
      `UPDATE players
          SET total_score = total_score + $2, updated_at = NOW()
        WHERE id = $1`,
      [playerId, score]
    );

    return c.json({ entry: rows[0] }, 201, corsHeaders);
  } catch (e) {
    console.error("score submit failed:", (e as Error).message);
    return c.json({ error: "Skor kaydedilemedi" }, 500, corsHeaders);
  }
});

/** Bir oyuncunun bölüm bazlı en yüksek skorları */
app.get("/level-scores/:playerId", async (c) => {
  try {
    const { rows } = await pool.query(
      `SELECT level_id, best_score, best_stars FROM level_scores WHERE player_id = $1`,
      [c.req.param("playerId")]
    );
    return c.json({ scores: rows }, 200, corsHeaders);
  } catch (e) {
    console.error("level-scores failed:", (e as Error).message);
    return c.json({ scores: [] }, 200, corsHeaders);
  }
});

export default app;
