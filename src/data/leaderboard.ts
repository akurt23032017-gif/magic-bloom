// Leaderboard System (Local Storage based)
export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  level: number;
  stars: number;
  date: string;
}

const LEADERBOARD_KEY = 'magic_bloom_leaderboard';
const MAX_ENTRIES = 50;

export function getLeaderboard(): LeaderboardEntry[] {
  const saved = localStorage.getItem(LEADERBOARD_KEY);
  if (saved) {
    try {
      return JSON.parse(saved).sort((a: LeaderboardEntry, b: LeaderboardEntry) => b.score - a.score);
    } catch {
      return [];
    }
  }
  return [];
}

export function addLeaderboardEntry(entry: Omit<LeaderboardEntry, 'id' | 'date'>): LeaderboardEntry {
  const leaderboard = getLeaderboard();
  const newEntry: LeaderboardEntry = {
    ...entry,
    id: `lb-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    date: new Date().toISOString(),
  };
  leaderboard.push(newEntry);
  leaderboard.sort((a, b) => b.score - a.score);
  if (leaderboard.length > MAX_ENTRIES) {
    leaderboard.splice(MAX_ENTRIES);
  }
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(leaderboard));
  return newEntry;
}

export function getTopScores(count: number = 10): LeaderboardEntry[] {
  return getLeaderboard().slice(0, count);
}

export function getPlayerRank(score: number): number {
  const leaderboard = getLeaderboard();
  return leaderboard.findIndex((entry) => entry.score < score) + 1 || leaderboard.length + 1;
}

export function shareScore(score: number, level: number, stars: number): string {
  const text = `🌸 Magic Bloom'da ${level}. seviyeyi ${stars} yıldızla bitirdim! Skorum: ${score.toLocaleString()} 🌟 Sen de oyna: ${window.location.origin}`;
  if (navigator.share) {
    navigator.share({
      title: 'Magic Bloom - Skorum',
      text,
      url: window.location.origin,
    }).catch(() => {});
  } else {
    // Fallback: copy to clipboard
    navigator.clipboard.writeText(text).then(() => {
      alert('Skor panoya kopyalandı! 📋');
    }).catch(() => {
      prompt('Skorunu paylaş:', text);
    });
  }
  return text;
}

export function shareGame(): void {
  const text = '🌸 Magic Bloom - Sihirli Çiçekler Eşleştirme Macerası! Ücretsiz oyna: ' + window.location.origin;
  if (navigator.share) {
    navigator.share({
      title: 'Magic Bloom',
      text,
      url: window.location.origin,
    }).catch(() => {});
  } else {
    navigator.clipboard.writeText(text).then(() => {
      alert('Oyun linki panoya kopyalandı! 📋');
    }).catch(() => {
      prompt('Oyun linkini paylaş:', text);
    });
  }
}