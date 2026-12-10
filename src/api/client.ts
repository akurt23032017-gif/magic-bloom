/**
 * Neon backend istemcisi.
 * - game-api: oyuncu profili, global leaderboard, skor gönderimi
 * - aiproxy: AI ipucu / koçluk / pet tavsiyesi (streaming)
 *
 * Tüm istekler Authorization: Bearer <JWT> ile yapılır (Neon Managed Auth).
 * Başarısız olursa oyun sessizce localStorage moduna düşer, böylece uygulama
 * offline / backend'e ulaşılamadığında da çalışmaya devam eder.
 */

import { getAuthToken } from './auth';

const GAME_API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GAME_API_URL ||
  "https://br-restless-meadow-bh6zjg1p-gameapi.compute.c-10.eu-central-1.aws.neon.tech";

const AI_API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_AI_API_URL ||
  "https://br-restless-meadow-bh6zjg1p-aiproxy.compute.c-10.eu-central-1.aws.neon.tech";

/** Sabit bir oyuncu kimliği üretir (cihaz bazlı) */
export function getPlayerId(): string {
  const KEY = "magic_bloom_player_id";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(KEY, id);
  }
  return id;
}

/** Oyuncu adı (ayarlanabilir) */
export function getPlayerName(): string {
  return localStorage.getItem("magic_bloom_player_name") || "Oyuncu";
}

export function setPlayerName(name: string): void {
  localStorage.setItem("magic_bloom_player_name", name.slice(0, 24));
}

export interface LeaderboardRow {
  id: string;
  player_id: string;
  player_name: string;
  score: number;
  level: number;
  stars: number;
  created_at: string;
}

export interface PlayerProfile {
  id: string;
  player_name: string;
  email: string;
  level: number;
  stars: number;
  gems: number;
  coins: number;
  total_score: number;
  games_played: number;
  language: string;
  active_pet_id: string | null;
}

/** Yetkilendirme başlığı hazırlar. Giriş yoksa null döner. */
async function authHeaders(): Promise<Record<string, string> | null> {
  const token = await getAuthToken();
  if (!token) return null;
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

/** Oyuncu profilini sunucuya kaydet/güncelle */
export async function syncPlayer(profile: {
  level: number;
  stars: number;
  gems: number;
  coins: number;
  totalScore: number;
  gamesPlayed: number;
  language: string;
  activePetId: string;
}): Promise<boolean> {
  try {
    const headers = await authHeaders();
    if (!headers) return false; // giriş yoksa sunucuya gönderme
    const res = await fetch(`${GAME_API_BASE}/player`, {
      method: "POST",
      headers,
      body: JSON.stringify(profile),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Global leaderboard'ı çek (hata durumunda null) */
export async function fetchLeaderboard(limit = 10): Promise<LeaderboardRow[] | null> {
  try {
    const res = await fetch(`${GAME_API_BASE}/leaderboard?limit=${limit}`);
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.entries) ? data.entries : null;
  } catch {
    return null;
  }
}

/** Bölüm bitince skoru sunucuya gönder */
export async function submitScore(score: number, level: number, stars: number): Promise<boolean> {
  try {
    const headers = await authHeaders();
    if (!headers) return false;
    const res = await fetch(`${GAME_API_BASE}/score`, {
      method: "POST",
      headers,
      body: JSON.stringify({ score, level, stars }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Oyuncunun bölüm bazlı en yüksek skorları */
export async function fetchLevelScores(): Promise<
  { level_id: number; best_score: number; best_stars: number }[] | null
> {
  try {
    const res = await fetch(`${GAME_API_BASE}/level-scores/${getPlayerId()}`);
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.scores) ? data.scores : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// AI istekleri (streaming SSE)
// ---------------------------------------------------------------------------

export type AIRequestType = "hint" | "coach" | "pet" | "custom";

/**
 * Kısa ömürlü (60 sn) AI erişim token'ı alır.
 * Gizli anahtar sunucuda kalır; tarayıcıya sadece imzalı token verilir.
 * Giriş (JWT) zorunludur.
 */
async function getAIToken(): Promise<string> {
  const headers = await authHeaders();
  if (!headers) {
    throw new Error("401: Oturum açmanız gerekiyor");
  }
  const res = await fetch(`${GAME_API_BASE}/ai-token`, {
    method: "POST",
    headers,
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error("401: Oturum açmanız gerekiyor");
    }
    throw new Error(`Token alınamadı (${res.status})`);
  }
  const data = await res.json();
  if (!data.token) throw new Error("Token alınamadı");
  return data.token;
}

/**
 * AI'dan yanıt alır. SSE stream'i okuyup metni biriktirir.
 * @param onDelta her parça geldiğinde çağrılır (canlı yazı efekti için)
 */
export async function askAI(
  type: AIRequestType,
  payload: Record<string, unknown>,
  language: string,
  onDelta?: (chunk: string) => void
): Promise<string> {
  // Her istek için yeni token al (token 60 sn geçerli)
  const token = await getAIToken();
  const auth = await authHeaders();
  if (!auth) throw new Error("401: Oturum açmanız gerekiyor");

  const res = await fetch(`${AI_API_BASE}/ask`, {
    method: "POST",
    headers: {
      ...auth,
      "X-AI-Token": token,
    },
    body: JSON.stringify({
      type,
      payload,
      language,
    }),
  });

  if (!res.ok || !res.body) {
    if (res.status === 401 || res.status === 403) {
      throw new Error("401: Oturum geçersiz, tekrar giriş yapın");
    }
    throw new Error(`AI isteği başarısız (${res.status})`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payloadStr = trimmed.slice(5).trim();
      if (!payloadStr || payloadStr === "[DONE]") continue;
      try {
        const evt = JSON.parse(payloadStr);
        if (evt.type === "text-delta" && typeof evt.delta === "string") {
          full += evt.delta;
          onDelta?.(evt.delta);
        }
      } catch {
        // parse edilemeyen satirlari yoksay
      }
    }
  }

  return full;
}

/** Backend erisilebilir mi? */
export async function isBackendOnline(): Promise<boolean> {
  try {
    const res = await fetch(`${GAME_API_BASE}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
