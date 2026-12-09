export interface DailyReward {
  day: number;
  coins: number;
  gems: number;
  energy: number;
  boosters?: { hammer: number; wand: number; shuffle: number };
  special?: string;
}

export const DAILY_REWARDS: DailyReward[] = [
  { day: 1, coins: 100, gems: 5, energy: 5 },
  { day: 2, coins: 150, gems: 5, energy: 5 },
  { day: 3, coins: 200, gems: 10, energy: 5, boosters: { hammer: 1, wand: 0, shuffle: 0 } },
  { day: 4, coins: 250, gems: 10, energy: 10 },
  { day: 5, coins: 300, gems: 15, energy: 5, boosters: { hammer: 0, wand: 1, shuffle: 0 } },
  { day: 6, coins: 400, gems: 15, energy: 10 },
  { day: 7, coins: 500, gems: 25, energy: 15, boosters: { hammer: 1, wand: 1, shuffle: 1 }, special: 'LEGENDARY' },
];

export function getTodayReward(): DailyReward {
  const today = new Date().toDateString();
  const lastClaim = localStorage.getItem('magic_bloom_daily_claim');
  if (lastClaim === today) return null;
  const streak = parseInt(localStorage.getItem('magic_bloom_daily_streak') || '0');
  const dayIndex = Math.min(streak, 6);
  return DAILY_REWARDS[dayIndex];
}

export function claimDailyReward(): { coins: number; gems: number; energy: number; boosters?: any; special?: string } {
  const reward = getTodayReward();
  if (!reward) return null;
  const today = new Date().toDateString();
  localStorage.setItem('magic_bloom_daily_claim', today);
  const currentStreak = parseInt(localStorage.getItem('magic_bloom_daily_streak') || '0');
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const lastClaim = localStorage.getItem('magic_bloom_daily_claim_date');
  if (lastClaim !== yesterday) {
    localStorage.setItem('magic_bloom_daily_streak', '1');
  } else {
    localStorage.setItem('magic_bloom_daily_streak', String(currentStreak + 1));
  }
  localStorage.setItem('magic_bloom_daily_claim_date', today);
  return reward;
}

export function resetDailyReward() {
  localStorage.removeItem('magic_bloom_daily_claim');
  localStorage.removeItem('magic_bloom_daily_streak');
  localStorage.removeItem('magic_bloom_daily_claim_date');
}

export function getStreak(): number {
  return parseInt(localStorage.getItem('magic_bloom_daily_streak') || '0');
}