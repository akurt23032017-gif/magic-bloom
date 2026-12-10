import type { Pool } from "pg";

/**
 * Postgres tabanlı hız sınırı (rate limiting).
 * Sliding-window yerine basit fixed-window sayaç kullanır.
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Belirli bir anahtar için pencere içi istek sayısını artırır.
 * @param windowSeconds pencere uzunluğu (saniye)
 */
export async function consume(
  pool: Pool,
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const { rows } = await pool.query(
    `INSERT INTO rate_limits (key, count, window_start)
     VALUES ($1, 1, NOW())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE
         WHEN rate_limits.window_start < NOW() - ($2 || ' seconds')::interval THEN 1
         ELSE rate_limits.count + 1
       END,
       window_start = CASE
         WHEN rate_limits.window_start < NOW() - ($2 || ' seconds')::interval THEN NOW()
         ELSE rate_limits.window_start
       END
     RETURNING count, window_start`,
    [key, String(windowSeconds)]
  );

  const row = rows[0];
  const count: number = row.count;
  const windowStart = new Date(row.window_start).getTime();
  const elapsed = Math.floor((Date.now() - windowStart) / 1000);
  const retryAfter = Math.max(1, windowSeconds - elapsed);

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: retryAfter,
  };
}

/** Süresi dolmuş sayaçları temizler (bakım görevi) */
export async function purgeExpired(pool: Pool): Promise<void> {
  await pool.query(
    `DELETE FROM rate_limits WHERE window_start < NOW() - INTERVAL '2 days'`
  );
}

/**
 * İstemci IP adresini çıkarır (Neon Function arkasında x-forwarded-for gelir).
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "unknown";
}
