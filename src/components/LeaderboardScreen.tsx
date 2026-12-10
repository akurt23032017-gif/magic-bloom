import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Trophy, Star, Share2, Medal, Cloud, CloudOff } from 'lucide-react';
import { getT } from '../i18n';
import { getTopScores, shareScore, shareGame, LeaderboardEntry } from '../data/leaderboard';
import { fetchLeaderboard, getPlayerId, type LeaderboardRow } from '../api/client';

interface LeaderboardScreenProps {
  currentScore: number;
  currentLevel: number;
  currentStars: number;
  language?: string;
  /** Giriş yapılmış mı? (global sıralama için) */
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
}

type Row = {
  id: string;
  playerName: string;
  score: number;
  level: number;
  stars: number;
  isMe?: boolean;
};

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  currentScore,
  currentLevel,
  currentStars,
  language = 'en',
  isAuthenticated = false,
  onRequireAuth,
}) => {
  const t = getT(language);
  const [rows, setRows] = useState<Row[]>([]);
  const [online, setOnline] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      // Global sıralama için giriş gerekir
      if (!isAuthenticated) {
        setOnline(false);
        const local: Row[] = getTopScores(10).map((e: LeaderboardEntry) => ({
          id: e.id,
          playerName: e.playerName,
          score: e.score,
          level: e.level,
          stars: e.stars,
        }));
        setRows(local);
        setLoading(false);
        return;
      }

      const remote = await fetchLeaderboard(10);
      if (cancelled) return;

      if (remote && remote.length > 0) {
        setOnline(true);
        const myId = getPlayerId();
        setRows(
          remote.map((r: LeaderboardRow) => ({
            id: String(r.id),
            playerName: r.player_name,
            score: r.score,
            level: r.level,
            stars: r.stars,
            isMe: r.player_id === myId,
          }))
        );
      } else {
        // Sunucuya ulaşılamadıysa veya boşsa yerel kayıtları kullan
        setOnline(remote !== null);
        const local: Row[] = getTopScores(10).map((e: LeaderboardEntry) => ({
          id: e.id,
          playerName: e.playerName,
          score: e.score,
          level: e.level,
          stars: e.stars,
        }));
        setRows(local);
      }
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  return (
    <div className="flex-1 w-full p-4 pb-24 overflow-y-auto">
      <div className="mx-auto max-w-md">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-6 text-center"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-[#FFD700] to-[#FF8C00] mb-3">
            <Trophy size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#FFD700]">{t.leaderboard || 'Leaderboard'}</h1>
          <p className="text-sm text-[#FDF4FF]/60">{t.bestScores || 'Best Scores'}</p>

          {/* Global / Local durum rozeti */}
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-[11px] text-[#FDF4FF]/60">
            {online === null || loading ? (
              <span>...</span>
            ) : online ? (
              <>
                <Cloud size={13} className="text-[#4ADE80]" />
                <span className="text-[#4ADE80]">
                  {language === 'tr' ? 'Global Sıralama' : 'Global Leaderboard'}
                </span>
              </>
            ) : (
              <>
                <CloudOff size={13} className="text-[#F59E0B]" />
                <span className="text-[#F59E0B]">
                  {language === 'tr' ? 'Çevrimdışı (Yerel)' : 'Offline (Local)'}
                </span>
              </>
            )}
          </div>
        </motion.div>

        {/* Your Score Card */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="mb-4 rounded-2xl border border-[#FFD700]/30 bg-gradient-to-r from-[#FFD700]/10 to-[#FF8C00]/10 p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[#FDF4FF]/60">{t.yourScore}</p>
              <p className="text-2xl font-bold text-[#FFD700]">{currentScore.toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#FDF4FF]/60">{t.level}</p>
              <p className="text-lg font-bold">{currentLevel}</p>
              <div className="flex gap-0.5 justify-end">
                {[1, 2, 3].map((s) => (
                  <Star key={s} size={14} className={s <= currentStars ? 'text-[#FFD700] fill-[#FFD700]' : 'text-white/20'} />
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={() => shareScore(currentScore, currentLevel, currentStars)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2 text-sm font-medium hover:bg-white/20"
          >
            <Share2 size={16} /> {t.shareScore}
          </button>
        </motion.div>

        {/* Leaderboard List */}
        <div className="space-y-2">
          {!isAuthenticated ? (
            <div className="rounded-2xl bg-white/5 p-8 text-center">
              <p className="text-3xl">🌍</p>
              <p className="mt-2 text-sm text-[#FDF4FF]/70">
                {language === 'tr'
                  ? 'Global sıralamayı görmek için giriş yap'
                  : 'Sign in to see the global leaderboard'}
              </p>
              {onRequireAuth && (
                <button
                  onClick={onRequireAuth}
                  className="mt-4 rounded-xl bg-gradient-to-r from-[#6B2FA0] to-[#9B59B6] px-5 py-2.5 text-sm font-bold text-white hover:scale-105 transition-transform"
                >
                  {language === 'tr' ? 'Giriş Yap' : 'Sign In'}
                </button>
              )}
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-2xl bg-white/5 p-8 text-center text-[#FDF4FF]/40">
              <Trophy size={48} className="mx-auto mb-3 opacity-30" />
              <p>{t.noScores}</p>
              <p className="text-xs mt-1">{t.beFirst}</p>
            </div>
          ) : (
            rows.map((entry: Row, index: number) => (
              <motion.div
                key={entry.id}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: index * 0.05 }}
                className={`flex items-center gap-3 rounded-xl p-3 ${
                  entry.isMe
                    ? 'border border-[#4ADE80]/50 bg-[#4ADE80]/10'
                    : index === 0
                    ? 'bg-gradient-to-r from-[#FFD700]/20 to-transparent border border-[#FFD700]/30'
                    : index === 1
                    ? 'bg-gradient-to-r from-[#C0C0C0]/10 to-transparent'
                    : index === 2
                    ? 'bg-gradient-to-r from-[#CD7F32]/10 to-transparent'
                    : 'bg-white/5'
                }`}
              >
                <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                  index === 0 ? 'bg-[#FFD700] text-[#2A0A5E]'
                  : index === 1 ? 'bg-[#C0C0C0] text-[#2A0A5E]'
                  : index === 2 ? 'bg-[#CD7F32] text-white'
                  : 'bg-white/10 text-white/60'
                }`}>
                  {index < 3 ? <Medal size={16} /> : index + 1}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {entry.playerName}
                    {entry.isMe && (
                      <span className="ml-1.5 rounded bg-[#4ADE80]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#4ADE80]">
                        SEN
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[#FDF4FF]/50">{t.level} {entry.level}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#FFD700]">{entry.score.toLocaleString()}</p>
                  <div className="flex gap-0.5 justify-end">
                    {[1, 2, 3].map((s) => (
                      <Star key={s} size={10} className={s <= entry.stars ? 'text-[#FFD700] fill-[#FFD700]' : 'text-white/20'} />
                    ))}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Share Game Button */}
        <button
          onClick={shareGame}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6B2FA0] to-[#9B59B6] py-3 font-bold text-white hover:scale-105 transition-transform"
        >
          <Share2 size={18} /> {t.shareGame}
        </button>
      </div>
    </div>
  );
};
