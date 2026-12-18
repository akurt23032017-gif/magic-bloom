import { neon } from "@neon/ai-sdk-provider";
import { streamText } from "ai";
import { Hono } from "hono";
import { Pool } from "pg";
import { attachDatabasePool } from "@neon/functions";
import { getSecret, verifyToken } from "./shared/auth";
import { consume, getClientIp } from "./shared/rateLimit";
import { verifyAuthToken } from "./shared/jwt";

// Neon AI Gateway üzerinden LLM çağrısı yapan fonksiyon.
// Model katalog ID'si olarak kullanılır (gemini-3-flash, claude-sonnet-4-6, gpt-5-mini...).
const MODEL_ID = "gemini-3-flash";

// Güvenlik limitleri
const MAX_AI_CALLS_PER_HOUR = 30; // oyuncu başına saatlik AI çağrısı
const MAX_AI_CALLS_PER_DAY = 120; // oyuncu başına günlük AI çağrısı
const MAX_TOKEN_ISSUES_PER_IP = 20; // IP başına saatlik token alma

// Postgres bağlantısı (modül seviyesinde bir kez açılır, isolate'lar arası yeniden kullanılır)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
});
attachDatabasePool(pool);

const app = new Hono();

// CORS — tarayıcıdan doğrudan çağrı için
const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-AI-Token, Authorization",
};

app.options("*", (c) => c.body(null, 204, corsHeaders));

/**
 * Oyun içi AI istekleri:
 *  - type: "hint"    -> mevcut bölüm için strateji ipucu
 *  - type: "coach"   -> oyuncu ilerlemesine göre motivasyon/koçluk mesajı
 *  - type: "pet"     -> aktif pet hakkında kısa hikaye/tavsiye
 *  - type: "custom"  -> serbest sohbet
 *
 * GÜVENLİK: "X-AI-Token" başlığında kısa ömürlü, HMAC ile imzalı token gerekir.
 * Token game-api tarafından üretilir; gizli anahtar yalnızca sunucuda kalır.
 */
app.post("/ask", async (c) => {
  // --- 1. Token doğrulama ---
  let playerId: string;
  try {
    const secret = getSecret();
    const token = c.req.header("x-ai-token");
    const payload = verifyToken(token, secret);
    if (!payload) {
      return c.json(
        { error: "Yetkisiz istek. Lütfen yenileyin." },
        401,
        corsHeaders
      );
    }
    playerId = payload.pid;
  } catch {
    return c.json({ error: "Sunucu yapılandırma hatası" }, 500, corsHeaders);
  }

  // --- 1b. Neon Auth JWT doğrulama (çift katman) ---
  // Token'ın gerçekten giriş yapmış bir kullanıcıya ait olduğunu doğrula.
  const user = await verifyAuthToken(c.req.raw);
  if (!user) {
    return c.json(
      { error: "Oturum geçersiz. Lütfen tekrar giriş yapın." },
      401,
      corsHeaders
    );
  }
  // Token'daki oyuncu ile JWT'deki kullanıcı eşleşmeli
  if (user.userId !== playerId) {
    return c.json(
      { error: "Yetkisiz istek." },
      403,
      corsHeaders
    );
  }

  // --- 2. Kota kontrolü (saatlik + günlük) ---
  try {
    const ip = getClientIp(c.req.raw);

    // Abonelik durumuna göre limitler (Plus = sınırsız)
    const { rows: quotaRows } = await pool.query(
      `SELECT q.hourly_limit, q.daily_limit, q.unlimited
         FROM ai_quotas q WHERE q.user_id = $1`,
      [playerId]
    );
    const quota = quotaRows[0];
    const unlimited = quota?.unlimited === true;
    const hourlyLimit = quota?.hourly_limit ?? MAX_AI_CALLS_PER_HOUR;
    const dailyLimit = quota?.daily_limit ?? MAX_AI_CALLS_PER_DAY;

    if (!unlimited) {
      const perHour = await consume(
        pool,
        `ai_call_hour:${playerId}`,
        hourlyLimit,
        3600
      );
      if (!perHour.allowed) {
        return c.json(
          { error: "Saatlik AI kullanım limitine ulaşıldı. Lütfen biraz sonra tekrar deneyin." },
          429,
          {
            ...corsHeaders,
            "Retry-After": String(perHour.retryAfterSeconds),
          }
        );
      }

      const perDay = await consume(
        pool,
        `ai_call_day:${playerId}`,
        dailyLimit,
        86400
      );
      if (!perDay.allowed) {
        return c.json(
          { error: "Günlük AI kullanım limitine ulaşıldı." },
          429,
          {
            ...corsHeaders,
            "Retry-After": String(perDay.retryAfterSeconds),
          }
        );
      }
    }

    // IP bazlı ek koruma (premium kullanıcılar dahil, daha yüksek limit)
    const perIp = await consume(pool, `ai_call_ip:${ip}`, unlimited ? 600 : 120, 3600);
    if (!perIp.allowed) {
      return c.json(
        { error: "Ağ üzerinden çok fazla istek gönderildi." },
        429,
        corsHeaders
      );
    }
  } catch (e) {
    console.error("rate limit check failed:", (e as Error).message);
    return c.json({ error: "İstek kontrol edilemedi" }, 500, corsHeaders);
  }

  // --- 3. İsteği işle ---
  const body = await c.req.json().catch(() => ({}));
  const type = (body.type || "custom") as string;
  const language = body.language || "tr";
  const payload = body.payload || {};

  const SYSTEM_PROMPT = `Sen "Magic Bloom" adlı büyüleyici match-3 oyununun oyun asistanısın.
Kurallar:
- Her zaman kullanıcının dilinde yanıt ver (${language}).
- Kısa, samimi ve eğlenceli ol. En fazla 3-4 cümle.
- Emoji kullanabilirsin ama abartma.
- Sayısal oyun verileri sana verilmişse ona dayanarak konuş.`;

  const prompts: Record<string, string> = {
    hint: `Oyuncu şu anda ${payload.levelId ?? 1}. bölümde. Hedef: ${payload.targetFlowers ?? 0} çiçek, ${payload.targetCrates ?? 0} kasa, ${payload.moves ?? 0} hamle. Aktif pet: ${payload.petName ?? "Bunny"}. Kısa bir strateji ipucu ver (hangi power-up'ı ne zaman kullanmalı).`,
    coach: `Oyuncu ilerlemesi: ${payload.level ?? 1}. bölüm, ${payload.stars ?? 0} yıldız, ${payload.coins ?? 0} altın, ${payload.gems ?? 0} gem, ${payload.energy ?? 0} enerji. Oyuncuya kısa, cesaret verici bir koçluk mesajı ver ve bir sonraki hedef öner.`,
    pet: `Oyuncunun aktif peti: ${payload.petName ?? "Bunny"} (tür: ${payload.petRarity ?? "Common"}). Pet hakkında 2 cümlelik kısa, sevimli bir ipucu/tavsiye ver.`,
    custom: String(body.prompt || "Oyuncuyu motive et."),
  };

  const prompt = prompts[type] || prompts.custom;

  try {
    // AI kullanımını logla (maliyet takibi ve analiz için)
    pool
      .query(
        `INSERT INTO ai_usage (player_id, type, model, language) VALUES ($1, $2, $3, $4)`,
        [playerId, type, MODEL_ID, language]
      )
      .catch((err) => console.error("ai_usage log failed:", err.message));

    const result = streamText({
      model: neon(MODEL_ID),
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: prompt }],
    });

    return result.toUIMessageStreamResponse({
      headers: corsHeaders,
    });
  } catch (error) {
    console.error("LLM Call Error:", error);
    return c.json({ error: "AI isteği başarısız oldu." }, 500, corsHeaders);
  }
});

/** Sağlık kontrolü + model bilgisi (kimlik doğrulama gerektirmez) */
app.get("/health", (c) =>
  c.json({
    status: "ok",
    model: MODEL_ID,
    gateway: process.env.NEON_AI_GATEWAY_BASE_URL ? "configured" : "missing",
    secured: Boolean(process.env.AI_GATEWAY_SECRET),
  }, 200, corsHeaders)
);

export default app;
