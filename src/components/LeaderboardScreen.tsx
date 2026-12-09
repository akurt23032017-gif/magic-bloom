import React from 'react';
import { motion } from 'motion/react';
import { Trophy, Star, Share2, Medal } from 'lucide-react';
import { getT } from '../i18n';
import { getTopScores, shareScore, shareGame, LeaderboardEntry } from '../data/leaderboard';

interface LeaderboardScreenProps {
  currentScore: number;
  currentLevel: number;
  currentStars: number;
  language?: string;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({ currentScore, currentLevel, currentStars, language = 'en' }) => {
  const t = getT(language);
  const topScores = getTopScores(10);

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
          {topScores.length === 0 ? (
            <div className="rounded-2xl bg-white/5 p-8 text-center text-[#FDF4FF]/40">
              <Trophy size={48} className="mx-auto mb-3 opacity-30" />
              <p>{t.noScores}</p>
              <p className="text-xs mt-1">{t.beFirst}</p>
            </div>
          ) : (
            topScores.map((entry: LeaderboardEntry, index: number) => (
              <motion.div
                key={entry.id}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: index * 0.05 }}
                className={`flex items-center gap-3 rounded-xl p-3 ${
                  index === 0 ? 'bg-gradient-to-r from-[#FFD700]/20 to-transparent border border-[#FFD700]/30'
                  : index === 1 ? 'bg-gradient-to-r from-[#C0C0C0]/10 to-transparent'
                  : index === 2 ? 'bg-gradient-to-r from-[#CD7F32]/10 to-transparent'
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
                  <p className="text-sm font-medium">{t.player} {index + 1}</p>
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