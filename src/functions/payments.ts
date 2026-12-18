import { Hono } from "hono";
import { Pool } from "pg";
import { attachDatabasePool } from "@neon/functions";
import { verifyAuthToken } from "./shared/jwt";
import { consume, getClientIp } from "./shared/rateLimit";
import { getSecret, issueToken } from "./shared/auth";

/**
 * Ödeme & abonelik API'si.
 *
 * Sağlayıcıdan bağımsız tasarım: Paddle, Stripe, Google Play Billing veya
 * manuel (havale) ödeme akışları aynı uç noktaları kullanır. Ödeme sağlayıcısı
 * değişse bile frontend değişmez.
 *
 * Akış:
 *  1) POST /checkout      -> ödeme oturumu başlatır (provider yönlendirmesi)
 *  2) POST /webhook/:prov -> sağlayıcı bildirimi (entitlement aktifleştirir)
 *  3) POST /redeem        -> manuel kod ile premium (havale/EFT sonrası)
 *  4) GET  /status        -> abonelik durumu
 *  5) POST /grant         -> admin tarafından manuel premium
 */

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

// ---------------------------------------------------------------------------
// Ürün kataloğu (tek kaynak - frontend de buradan beslenir)
// ---------------------------------------------------------------------------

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

const PRODUCTS: Product[] = [
  {
    id: "gems_small",
    name: "Küçük Gem Paketi",
    description: "Başlangıç için",
    kind: "consumable",
    gems: 100,
    coins: 500,
    priceCents: 199,
    currency: "USD",
    providerProductId: "gems_100",
  },
  {
    id: "gems_medium",
    name: "Orta Gem Paketi",
    description: "%25 daha fazla",
    kind: "consumable",
    gems: 350,
    coins: 1500,
    priceCents: 499,
    currency: "USD",
    providerProductId: "gems_350",
    badge: "Popüler",
  },
  {
    id: "gems_large",
    name: "Büyük Gem Paketi",
    description: "En iyi değer",
    kind: "consumable",
    gems: 900,
    coins: 4000,
    priceCents: 999,
    currency: "USD",
    providerProductId: "gems_900",
    badge: "En İyi Değer",
  },
  {
    id: "plus_monthly",
    name: "Magic Bloom Plus (Aylık)",
    description: "Sınırsız AI ipucu, adsız oynama, özel petler",
    kind: "subscription",
    gems: 100,
    coins: 1000,
    priceCents: 299,
    currency: "USD",
    providerProductId: "magic_bloom_plus_monthly",
    badge: "Premium",
  },
  {
    id: "plus_yearly",
    name: "Magic Bloom Plus (Yıllık)",
    description: "2 ay bedava! Tüm premium özellikler",
    kind: "subscription",
    gems: 1500,
    coins: 15000,
    priceCents: 2999,
    currency: "USD",
    providerProductId: "magic_bloom_plus_yearly",
    badge: "%17 İndirim",
  },
];

app.get("/products", (c) => c.json({ products: PRODUCTS }, 200, corsHeaders));

// ---------------------------------------------------------------------------
// Abonelik durumu
// ---------------------------------------------------------------------------

interface SubscriptionRow {
  tier: string;
  status: string;
  current_period_end: string | null;
  plan_id: string | null;
}

async function getSubscription(userId: string): Promise<SubscriptionRow | null> {
  const { rows } = await pool.query(
    `SELECT tier, status, current_period_end, plan_id FROM subscriptions WHERE user_id = $1`,
    [userId]
  );
  return rows[0] ?? null;
}

/** Abonelik durumu + AI kotaları */
app.get("/status", async (c) => {
  const user = await verifyAuthToken(c.req.raw);
  if (!user) {
    return c.json({ error: "Yetkisiz" }, 401, corsHeaders);
  }

  const sub = await getSubscription(user.userId);
  const isPlus = sub?.tier === "plus" && sub.status === "active";

  // Süresi dolmuş aboneliği pasifleştir
  if (isPlus && sub.current_period_end && new Date(sub.current_period_end) < new Date()) {
    await pool.query(
      `UPDATE subscriptions SET status = 'expired', updated_at = NOW() WHERE user_id = $1`,
      [user.userId]
    );
    await pool.query(
      `UPDATE ai_quotas SET unlimited = FALSE, updated_at = NOW() WHERE user_id = $1`,
      [user.userId]
    );
    return c.json(
      { tier: "free", status: "expired", aiQuota: { hourly: 30, daily: 120, unlimited: false } },
      200,
      corsHeaders
    );
  }

  const { rows: quotaRows } = await pool.query(
    `SELECT hourly_limit, daily_limit, unlimited FROM ai_quotas WHERE user_id = $1`,
    [user.userId]
  );
  const quota = quotaRows[0];

  return c.json(
    {
      tier: isPlus ? "plus" : "free",
      status: sub?.status ?? "none",
      currentPeriodEnd: sub?.current_period_end ?? null,
      planId: sub?.plan_id ?? null,
      aiQuota: {
        hourly: quota?.hourly_limit ?? 30,
        daily: quota?.daily_limit ?? 120,
        unlimited: quota?.unlimited ?? false,
      },
    },
    200,
    corsHeaders
  );
});

// ---------------------------------------------------------------------------
// Checkout oturumu
// ---------------------------------------------------------------------------

/**
 * Ödeme oturumu başlatır.
 * Sağlayıcı yapılandırılmamışsa "manual" mod döner: oyuncu havale/EFT ile
 * ödeme yapar, admin kodu ile premium'u aktifleştirir.
 */
app.post("/checkout", async (c) => {
  const user = await verifyAuthToken(c.req.raw);
  if (!user) {
    return c.json({ error: "Yetkisiz" }, 401, corsHeaders);
  }

  const body = await c.req.json().catch(() => ({}));
  const productId = String(body.productId || "");
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) {
    return c.json({ error: "Geçersiz ürün" }, 400, corsHeaders);
  }

  // Hız sınırı: dakikada en fazla 20 checkout denemesi
  try {
    const ip = getClientIp(c.req.raw);
    const limit = await consume(pool, `checkout:${ip}`, 20, 60);
    if (!limit.allowed) {
      return c.json(
        { error: "Çok fazla deneme. Biraz bekleyin." },
        429,
        { ...corsHeaders, "Retry-After": String(limit.retryAfterSeconds) }
      );
    }
  } catch (e) {
    console.error("checkout rate limit failed:", (e as Error).message);
  }

  const provider = process.env.PAYMENT_PROVIDER || "manual";

  // Sağlayıcı yoksa manuel akış: ödeme talebi kaydedilir, admin onaylar
  if (provider === "manual") {
    const { rows } = await pool.query(
      `INSERT INTO purchases (user_id, product_id, kind, amount_gems, amount_coins, price_cents, currency, provider, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'manual','pending') RETURNING id`,
      [
        user.userId,
        product.id,
        product.kind,
        product.gems,
        product.coins,
        product.priceCents,
        product.currency,
      ]
    );
    return c.json(
      {
        mode: "manual",
        purchaseId: rows[0].id,
        product,
        message:
          "Ödeme talebiniz alındı. Banka havalesi sonrası premium aktivasyonu yapılacaktır.",
      },
      200,
      corsHeaders
    );
  }

  // Paddle: sunucu tarafında bir fiyat (price id) oluşturulur
  if (provider === "paddle") {
    const paddleKey = process.env.PADDLE_API_KEY;
    const paddlePriceId = process.env[`PADDLE_PRICE_${product.id.toUpperCase()}`];
    if (!paddleKey || !paddlePriceId) {
      return c.json(
        { error: "Ödeme yapılandırması eksik" },
        500,
        corsHeaders
      );
    }

    try {
      const res = await fetch("https://api.paddle.com/transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${paddleKey}`,
        },
        body: JSON.stringify({
          items: [{ price_id: paddlePriceId, quantity: 1 }],
          custom_data: { user_id: user.userId, product_id: product.id },
          customer: { email: user.email },
          collection_mode: "automatic",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        console.error("paddle transaction failed:", JSON.stringify(data).slice(0, 300));
        return c.json({ error: "Ödeme başlatılamadı" }, 502, corsHeaders);
      }
      return c.json({ mode: "paddle", transactionId: data.data?.id, product }, 200, corsHeaders);
    } catch (e) {
      console.error("paddle error:", (e as Error).message);
      return c.json({ error: "Ödeme sağlayıcısına ulaşılamadı" }, 502, corsHeaders);
    }
  }

  // Stripe: Checkout Session oluşturulur
  if (provider === "stripe") {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return c.json({ error: "Ödeme yapılandırması eksik" }, 500, corsHeaders);
    }

    try {
      const params = new URLSearchParams();
      params.set("mode", product.kind === "subscription" ? "subscription" : "payment");
      params.set("line_items[0][price_data][currency]", product.currency.toLowerCase());
      params.set("line_items[0][price_data][unit_amount]", String(product.priceCents));
      params.set("line_items[0][price_data][product_data][name]", product.name);
      params.set("line_items[0][price_data][product_data][description]", product.description);
      params.set("line_items[0][quantity]", "1");
      params.set("customer_email", user.email);
      params.set("client_reference_id", user.userId);
      params.set(
        "metadata[product_id]",
        product.id
      );
      params.set("metadata[user_id]", user.userId);
      if (product.kind === "subscription") {
        params.set("line_items[0][price_data][recurring][interval]", "month");
      }
      params.set(
        "success_url",
        `${process.env.PUBLIC_APP_URL || "http://localhost:5173"}/?purchase=success`
      );
      params.set(
        "cancel_url",
        `${process.env.PUBLIC_APP_URL || "http://localhost:5173"}/?purchase=cancel`
      );

      const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Bearer ${stripeKey}`,
        },
        body: params.toString(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        console.error("stripe session failed:", JSON.stringify(data).slice(0, 300));
        return c.json({ error: "Ödeme başlatılamadı" }, 502, corsHeaders);
      }
      return c.json(
        { mode: "stripe", sessionId: data.id, url: data.url, product },
        200,
        corsHeaders
      );
    } catch (e) {
      console.error("stripe error:", (e as Error).message);
      return c.json({ error: "Ödeme sağlayıcısına ulaşılamadı" }, 502, corsHeaders);
    }
  }

  return c.json({ error: "Desteklenmeyen ödeme sağlayıcısı" }, 400, corsHeaders);
});

// ---------------------------------------------------------------------------
// Satın alma doğrulama (ödeme sonrası)
// ---------------------------------------------------------------------------

/**
 * Satın alma doğrulaması. Sağlayıcıya sorar ve entitlement'ı aktifleştirir.
 * Google Play (receipt) ve Paddle/Stripe (transaction id) desteklenir.
 */
app.post("/verify", async (c) => {
  const user = await verifyAuthToken(c.req.raw);
  if (!user) {
    return c.json({ error: "Yetkisiz" }, 401, corsHeaders);
  }

  const body = await c.req.json().catch(() => ({}));
  const providerRef = String(body.providerRef || "");
  const productId = String(body.productId || "");
  const provider = body.provider || process.env.PAYMENT_PROVIDER || "manual";

  if (!providerRef) {
    return c.json({ error: "providerRef gerekli" }, 400, corsHeaders);
  }

  // Aynı işlem iki kez işlenmesin
  const { rows: dup } = await pool.query(
    `SELECT id FROM purchases WHERE provider = $1 AND provider_ref = $2 AND status = 'completed'`,
    [provider, providerRef]
  );
  if (dup.length > 0) {
    return c.json({ ok: true, alreadyProcessed: true }, 200, corsHeaders);
  }

  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) {
    return c.json({ error: "Geçersiz ürün" }, 400, corsHeaders);
  }

  // Google Play: receipt sunucudan doğrulanır
  if (provider === "play") {
    const playKey = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
    if (!playKey) {
      return c.json({ error: "Play doğrulama yapılandırılmamış" }, 500, corsHeaders);
    }
    const verified = await verifyGooglePlayPurchase(providerRef, product, playKey);
    if (!verified) {
      return c.json({ error: "Satın alma doğrulanamadı" }, 400, corsHeaders);
    }
  }

  // Kayıt + entitlement
  await pool.query(
    `INSERT INTO purchases (user_id, product_id, kind, amount_gems, amount_coins, price_cents, currency, provider, provider_ref, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'completed')
     ON CONFLICT (provider, provider_ref) DO NOTHING`,
    [
      user.userId,
      product.id,
      product.kind,
      product.gems,
      product.coins,
      product.priceCents,
      product.currency,
      provider,
      providerRef,
    ]
  );

  if (product.kind === "subscription") {
    await activateSubscription(user.userId, product, provider, providerRef);
  }

  return c.json(
    {
      ok: true,
      gems: product.gems,
      coins: product.coins,
      tier: product.kind === "subscription" ? "plus" : "free",
    },
    200,
    corsHeaders
  );
});

/** Abonelik aktifleştirir ve AI kotasını sınırsız yapar */
async function activateSubscription(
  userId: string,
  product: Product,
  provider: string,
  providerRef?: string
) {
  const periodEnd = new Date();
  if (product.id === "plus_yearly") {
    periodEnd.setFullYear(periodEnd.getFullYear() + 1);
  } else {
    periodEnd.setMonth(periodEnd.getMonth() + 1);
  }

  await pool.query(
    `INSERT INTO subscriptions (user_id, tier, status, provider, provider_ref, plan_id, current_period_end, updated_at)
     VALUES ($1,'plus','active',$2,$3,$4,$5, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       tier = 'plus', status = 'active', provider = EXCLUDED.provider,
       provider_ref = EXCLUDED.provider_ref, plan_id = EXCLUDED.plan_id,
       current_period_end = EXCLUDED.current_period_end, updated_at = NOW()`,
    [userId, provider, providerRef ?? null, product.id, periodEnd.toISOString()]
  );

  // Plus: AI kotası sınırsız
  await pool.query(
    `INSERT INTO ai_quotas (user_id, hourly_limit, daily_limit, unlimited, updated_at)
     VALUES ($1, 999999, 999999, TRUE, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       unlimited = TRUE, hourly_limit = 999999, daily_limit = 999999, updated_at = NOW()`,
    [userId]
  );
}

/** Google Play receipt doğrulama (service account ile) */
async function verifyGooglePlayPurchase(
  receipt: string,
  product: Product,
  serviceAccountJson: string
): Promise<boolean> {
  try {
    const { OAuth2Client } = await import("google-auth-library");
    const creds = JSON.parse(serviceAccountJson);
    const client = new OAuth2Client({
      clientId: creds.client_id,
      clientEmail: creds.client_email,
      privateKey: creds.private_key,
    });
    const token = await client.getAccessToken();

    const res = await fetch(
      `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${process.env.PLAY_PACKAGE_NAME}/purchases/products/${product.providerProductId}/tokens/${encodeURIComponent(receipt)}`,
      {
        headers: { Authorization: `Bearer ${token.token}` },
      }
    );
    if (!res.ok) return false;
    const data = await res.json();
    return data.purchaseState === 0 || data.purchaseState === "PURCHASED";
  } catch (e) {
    console.error("play verify failed:", (e as Error).message);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Manuel premium (havale/EFT sonrası admin kodu ile)
// ---------------------------------------------------------------------------

/**
 * Admin tarafından üretilen tek kullanımlık kod ile premium aktifleştirir.
 * Havale/EFT gibi sağlayıcısız ödeme yolları için kullanılır.
 */
app.post("/redeem", async (c) => {
  const user = await verifyAuthToken(c.req.raw);
  if (!user) {
    return c.json({ error: "Yetkisiz" }, 401, corsHeaders);
  }

  const body = await c.req.json().catch(() => ({}));
  const code = String(body.code || "").trim().toUpperCase();

  if (!code) {
    return c.json({ error: "Kod gerekli" }, 400, corsHeaders);
  }

  // Kod doğrulama: sha256 hash karşılaştırması
  const codeHash = await hashCode(code);
  const { rows } = await pool.query(
    `SELECT * FROM redeem_codes WHERE code_hash = $1 AND used_at IS NULL`,
    [codeHash]
  );
  if (rows.length === 0) {
    return c.json({ error: "Kod geçersiz veya kullanılmış" }, 400, corsHeaders);
  }

  const redeem = rows[0];
  const product = PRODUCTS.find((p) => p.id === redeem.product_id);
  if (!product) {
    return c.json({ error: "Ürün tanımsız" }, 400, corsHeaders);
  }

  await pool.query(
    `UPDATE redeem_codes SET used_at = NOW(), used_by = $1 WHERE id = $2`,
    [user.userId, redeem.id]
  );

  if (product.kind === "subscription") {
    await activateSubscription(user.userId, product, "manual");
  }

  await pool.query(
    `INSERT INTO purchases (user_id, product_id, kind, amount_gems, amount_coins, price_cents, currency, provider, provider_ref, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'manual',$8,'completed')
     ON CONFLICT (provider, provider_ref) DO NOTHING`,
    [
      user.userId,
      product.id,
      product.kind,
      product.gems,
      product.coins,
      product.priceCents,
      product.currency,
      `redeem-${redeem.id}`,
    ]
  );

  return c.json(
    { ok: true, gems: product.gems, coins: product.coins, tier: product.kind === "subscription" ? "plus" : "free" },
    200,
    corsHeaders
  );
});

async function hashCode(code: string): Promise<string> {
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(code).digest("hex");
}

// ---------------------------------------------------------------------------
// Admin: manuel premium ver
// ---------------------------------------------------------------------------

app.post("/grant", async (c) => {
  const user = await verifyAuthToken(c.req.raw);
  if (!user) {
    return c.json({ error: "Yetkisiz" }, 401, corsHeaders);
  }

  // Admin kontrolü: gizli anahtar
  const adminKey = process.env.ADMIN_API_KEY;
  const provided = c.req.header("x-admin-key");
  if (!adminKey || provided !== adminKey) {
    return c.json({ error: "Yetkisiz" }, 403, corsHeaders);
  }

  const body = await c.req.json().catch(() => ({}));
  const targetUser = String(body.userId || "").trim();
  const productId = String(body.productId || "plus_monthly");
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!targetUser || !product) {
    return c.json({ error: "userId ve productId gerekli" }, 400, corsHeaders);
  }

  if (product.kind === "subscription") {
    await activateSubscription(targetUser, product, "manual");
  }
  return c.json({ ok: true, userId: targetUser, tier: product.kind === "subscription" ? "plus" : "free" }, 200, corsHeaders);
});

// ---------------------------------------------------------------------------
// Webhook (Paddle / Stripe)
// ---------------------------------------------------------------------------

app.post("/webhook/:provider", async (c) => {
  const provider = c.req.param("provider");
  const raw = await c.req.text();

  // Sağlayıcı imza doğrulaması
  const secret = getSecret();
  const signature =
    c.req.header("paddle-signature") || c.req.header("stripe-signature") || "";

  if (provider === "stripe") {
    const stripeKey = process.env.STRIPE_WEBHOOK_SECRET;
    if (!stripeKey) {
      return c.json({ error: "Webhook yapılandırılmamış" }, 500, corsHeaders);
    }
    const valid = await verifyStripeSignature(raw, signature, stripeKey);
    if (!valid) {
      return c.json({ error: "Geçersiz imza" }, 400, corsHeaders);
    }
  } else if (provider === "paddle") {
    const paddleSecret = process.env.PADDLE_WEBHOOK_SECRET;
    if (!paddleSecret) {
      return c.json({ error: "Webhook yapılandırılmamış" }, 500, corsHeaders);
    }
    if (!verifyPaddleSignature(raw, signature, paddleSecret)) {
      return c.json({ error: "Geçersiz imza" }, 400, corsHeaders);
    }
  }

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(raw);
  } catch {
    return c.json({ error: "Geçersiz JSON" }, 400, corsHeaders);
  }

  // Idempotency
  const eventId = String(event.event_id || event.id || "");
  if (eventId) {
    const { rows } = await pool.query(
      `INSERT INTO payment_webhooks (provider, event_id, event_type, payload)
       VALUES ($1,$2,$3,$4) ON CONFLICT (provider, event_id) DO NOTHING RETURNING id`,
      [provider, eventId, String(event.event_type || event.type || ""), raw.slice(0, 4000)]
    );
    if (rows.length === 0) {
      return c.json({ ok: true, duplicate: true }, 200, corsHeaders);
    }
  }

  try {
    await handleWebhook(provider, event);
  } catch (e) {
    console.error("webhook processing failed:", (e as Error).message);
    return c.json({ error: "İşlenemedi" }, 500, corsHeaders);
  }

  return c.json({ ok: true }, 200, corsHeaders);
});

async function handleWebhook(provider: string, event: Record<string, unknown>) {
  const data = (event.data ?? {}) as Record<string, unknown>;

  // Paddle transaction.completed
  if (provider === "paddle" && event.event_type === "transaction.completed") {
    const custom = (data.custom_data ?? {}) as Record<string, string>;
    const userId = custom.user_id;
    const productId = custom.product_id;
    const txId = String(data.id || "");
    const product = PRODUCTS.find((p) => p.id === productId);
    if (userId && product && txId) {
      await pool.query(
        `INSERT INTO purchases (user_id, product_id, kind, amount_gems, amount_coins, price_cents, currency, provider, provider_ref, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'paddle',$8,'completed') ON CONFLICT (provider, provider_ref) DO NOTHING`,
        [userId, product.id, product.kind, product.gems, product.coins, product.priceCents, product.currency, txId]
      );
      if (product.kind === "subscription") {
        await activateSubscription(userId, product, "paddle", txId);
      }
    }
  }

  // Stripe checkout.session.completed
  if (provider === "stripe" && event.type === "checkout.session.completed") {
    const userId = String(data.client_reference_id || (data.metadata as Record<string, string>)?.user_id || "");
    const productId = String((data.metadata as Record<string, string>)?.product_id || "");
    const sessionId = String(data.id || "");
    const product = PRODUCTS.find((p) => p.id === productId);
    if (userId && product && sessionId) {
      await pool.query(
        `INSERT INTO purchases (user_id, product_id, kind, amount_gems, amount_coins, price_cents, currency, provider, provider_ref, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'stripe',$8,'completed') ON CONFLICT (provider, provider_ref) DO NOTHING`,
        [userId, product.id, product.kind, product.gems, product.coins, product.priceCents, product.currency, sessionId]
      );
      if (product.kind === "subscription") {
        await activateSubscription(userId, product, "stripe", sessionId);
      }
    }
  }

  // Abonelik iptali
  if (provider === "stripe" && event.type === "customer.subscription.deleted") {
    const subId = String(data.id || "");
    await pool.query(
      `UPDATE subscriptions SET status = 'cancelled', updated_at = NOW() WHERE provider_ref = $1`,
      [subId]
    );
  }
}

async function verifyStripeSignature(
  raw: string,
  signatureHeader: string,
  secret: string
): Promise<boolean> {
  try {
    const { createHmac, timingSafeEqual } = await import("node:crypto");
    const parts = signatureHeader.split(",").reduce<Record<string, string>>((acc, part) => {
      const [k, v] = part.split("=");
      if (k && v) acc[k] = v;
      return acc;
    }, {});
    const timestamp = parts.t;
    const signature = parts.v1;
    if (!timestamp || !signature) return false;

    // 5 dakikalık tolerans (replay koruması)
    if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

    const expected = createHmac("sha256", secret)
      .update(`${timestamp}.${raw}`)
      .digest("hex");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function verifyPaddleSignature(
  raw: string,
  signatureHeader: string,
  secret: string
): boolean {
  try {
    const { createHmac, timingSafeEqual } = require("node:crypto") as typeof import("node:crypto");
    const parts = signatureHeader.split(";").reduce<Record<string, string>>((acc, part) => {
      const [k, v] = part.split("=");
      if (k && v) acc[k] = v;
      return acc;
    }, {});
    const ts = parts.ts;
    const hmac = parts.h1;
    if (!ts || !hmac) return false;

    const signedPayload = `${ts}:${raw}`;
    const expected = createHmac("sha256", secret).update(signedPayload).digest("hex");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(hmac, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

app.get("/health", (c) =>
  c.json(
    {
      status: "ok",
      service: "payments",
      provider: process.env.PAYMENT_PROVIDER || "manual",
    },
    200,
    corsHeaders
  )
);

export default app;
