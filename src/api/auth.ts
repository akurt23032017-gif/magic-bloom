import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

/**
 * Neon Managed Auth istemcisi (Better Auth method seti).
 * Auth sunucusu Neon tarafından yönetilir; veritabanı adapter'ı veya migration
 * çalıştırmaya gerek yoktur.
 *
 * VITE_NEON_AUTH_URL ortam değişkeni .env içinde tanımlıdır.
 * Değer yoksa build sırasında hata vermemesi için boş string fallback kullanılır.
 */
export const authClient = createAuthClient(
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_NEON_AUTH_URL || "",
  {
    // Session cookie auth sunucusunun domain'inde tutulur; gönderilmesi için
    // fetch seçenekleri adapter factory içine verilir.
    adapter: BetterAuthReactAdapter({
      fetchOptions: {
        credentials: "include",
      },
    }),
  }
);

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  image?: string | null;
  emailVerified?: boolean;
}

/** Mevcut oturumu getirir (yoksa null). */
export async function getSessionUser(): Promise<AuthUser | null> {
  try {
    const { data } = await authClient.getSession();
    return (data?.user as AuthUser) ?? null;
  } catch {
    return null;
  }
}

/** Kısa ömürlü JWT alır (Function'a yetkilendirme için). */
export async function getAuthToken(): Promise<string | null> {
  try {
    const { data } = await authClient.token();
    return data?.token ?? null;
  } catch {
    return null;
  }
}
