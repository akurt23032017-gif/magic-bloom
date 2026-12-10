import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Neon Function'lar arasında paylaşılan kimlik doğrulama yardımcıları.
 *
 * Tasarım:
 *  - Gizli anahtar (AI_GATEWAY_SECRET) SADECE sunucu tarafında (Function env) yaşar.
 *  - Tarayıcı, kısa ömürlü (60 sn) imzalı bir token alır.
 *  - AI endpoint'i token'ı doğrular; imzasız/eşsüreli istekler 401 alır.
 */

export const TOKEN_TTL_SECONDS = 60;

export interface AiTokenPayload {
  /** oyuncu id */
  pid: string;
  /** oluşturulma zamanı (unix sn) */
  iat: number;
  /** bitiş zamanı (unix sn) */
  exp: number;
  /** tekrar kullanımı engelleyen nonce */
  nonce: string;
}

export function getSecret(): string {
  const secret = process.env.AI_GATEWAY_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AI_GATEWAY_SECRET tanımlı değil veya çok kısa");
  }
  return secret;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function unb64url(input: string): Buffer {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

/** Token imzalar */
export function signToken(payload: AiTokenPayload, secret: string): string {
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(createHmac("sha256", secret).update(body).digest());
  return `${body}.${sig}`;
}

/** Token'ı doğrular. Geçersiz/süresi dolmuş ise null döner. */
export function verifyToken(token: string | null, secret: string): AiTokenPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [body, sig] = parts;
  const expected = createHmac("sha256", secret).update(body).digest();

  let provided: Buffer;
  try {
    provided = unb64url(sig);
  } catch {
    return null;
  }

  if (provided.length !== expected.length) return null;
  if (!timingSafeEqual(provided, expected)) return null;

  try {
    const payload = JSON.parse(unb64url(body).toString("utf8")) as AiTokenPayload;
    if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) return null;
    if (!payload.pid) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Yeni token üretir */
export function issueToken(playerId: string, secret: string): string {
  const now = Math.floor(Date.now() / 1000);
  return signToken(
    {
      pid: playerId,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
      nonce: randomBytes(12).toString("hex"),
    },
    secret
  );
}
