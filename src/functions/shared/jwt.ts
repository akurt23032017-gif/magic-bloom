// Neon Managed Auth oturum doğrulama.
//
// Tarayıcı Better Auth session cookie'si ile oturum açar.
// Backend (Neon Function) tarafında iki seçenek vardır:
//  1) Authorization: Bearer <JWT>  -> JWKS ile doğrudan doğrulama (en hızlı)
//  2) Cookie (session token)        -> Auth sunucusunda JWT'ye çevrilir
//
// Bu modül her ikisini destekler; önce Bearer JWT, yoksa session cookie denenir.

import { createRemoteJWKSet, jwtVerify } from "jose";
import type { JWTPayload } from "jose";

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks() {
  if (!jwks) {
    const url = process.env.NEON_AUTH_JWKS_URL;
    if (!url) throw new Error("NEON_AUTH_JWKS_URL tanımlı değil");
    jwks = createRemoteJWKSet(new URL(url));
  }
  return jwks;
}

function getIssuer(): string {
  const base = process.env.NEON_AUTH_BASE_URL;
  if (!base) throw new Error("NEON_AUTH_BASE_URL tanımlı değil");
  return new URL(base).origin;
}

export interface VerifiedUser {
  userId: string;
  email: string;
  name: string;
  payload: JWTPayload;
}

/** Session cookie'den JWT çevirir (Auth sunucusuna sorar). */
async function jwtFromCookie(request: Request): Promise<string | null> {
  const base = process.env.NEON_AUTH_BASE_URL;
  if (!base) return null;

  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  try {
    const res = await fetch(`${base}/token`, {
      method: "GET",
      headers: {
        Cookie: cookieHeader,
        Origin: new URL(base).origin,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { token?: string };
    return data.token ?? null;
  } catch {
    return null;
  }
}

/**
 * İstekteki kimlik bilgisini doğrular.
 * Authorization: Bearer <JWT> veya session cookie kabul eder.
 * Geçerli değilse null döner.
 */
export async function verifyAuthToken(
  request: Request
): Promise<VerifiedUser | null> {
  let token: string | null = null;

  const header = request.headers.get("authorization");
  if (header && header.toLowerCase().startsWith("bearer ")) {
    token = header.slice(7).trim();
  }

  // Bearer yoksa session cookie'den JWT çevirmeyi dene
  if (!token) {
    token = await jwtFromCookie(request);
  }

  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwks(), {
      issuer: getIssuer(),
    });
    if (!payload.sub) return null;

    return {
      userId: payload.sub,
      email: typeof payload.email === "string" ? payload.email : "",
      name:
        typeof payload.name === "string"
          ? payload.name
          : typeof payload.email === "string"
          ? payload.email.split("@")[0]
          : "Oyuncu",
      payload,
    };
  } catch {
    return null;
  }
}
