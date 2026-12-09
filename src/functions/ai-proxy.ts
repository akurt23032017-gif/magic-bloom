import { neon } from "@neon/ai-sdk-provider";
import { streamText } from "ai";
import { Hono } from "hono";
import { Pool } from "pg";
import { attachDatabasePool } from "@neon/functions";

// Neon AI Gateway üzerinden LLM çağrısı yapan fonksiyon.
// Model katalog ID'si olarak kullanılır (gemini-3-flash, claude-sonnet-4-6, gpt-5-mini...).
const MODEL_ID = "gemini-3-flash";

// Postgres bağlantısı (modül seviyesinde bir kez açılır, isolate'lar arası yeniden kullanılır)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
});
attachDatabasePool(pool);

const app = new Hono();

// Basit CORS — tarayıcıdan doğrudan çağrı için
const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

app.options("*", (c) => c.body(null, 204, corsHeaders));

/**
 * Oyun içi AI istekleri:
 *  - type: "hint"    -> mevcut bölüm için strateji ipucu
 *  - type: "coach"   -> oyuncu ilerlemesine göre motivasyon/koçluk mesajı
 *  - type: "pet"     -> aktif pet hakkında kısa hikaye/tavsiye
 *  - type: "custom"  -> serbest sohbet
 */
app.post("/ask", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const type = (body.type || "custom") as string;
  const language = body.language || "tr";
  const payload = body.payload || {};
  const playerId = body.playerId || "anonymous";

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

// Sağlık kontrolü + model bilgisi
app.get("/health", (c) =>
  c.json({
    status: "ok",
    model: MODEL_ID,
    gateway: process.env.NEON_AI_GATEWAY_BASE_URL ? "configured" : "missing",
  }, 200, corsHeaders)
);

// Eski test endpoint'i (korunuyor)
app.get("/chat", async (c) => {
  const result = streamText({
    model: neon(MODEL_ID),
    messages: [
      { role: "user", content: "Neon AI Gateway nedir? Kısa ve teknik bir özet yap." },
    ],
  });
  return result.toUIMessageStreamResponse({ headers: corsHeaders });
});

export default app;
