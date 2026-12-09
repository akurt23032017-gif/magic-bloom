import React from 'react';
import { motion } from 'motion/react';
import { X, Gift, Coins, Gem, Zap, Star } from 'lucide-react';
import { getTodayReward, claimDailyReward, getStreak, DAILY_REWARDS } from '../data/dailyRewards';

interface DailyRewardModalProps {
  onClose: () => void;
  onClaim: (reward: { coins: number; gems: number; energy: number; boosters?: any; special?: string }) => void;
  stats: any;
}

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({ onClose, onClaim, stats }) => {
  const todayReward = getTodayReward();
  const streak = getStreak();

  if (!todayReward) {
    return null;
  }

  const handleClaim = () => {
    const reward = claimDailyReward();
    if (reward) {
      onClaim(reward);
      onClose();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.8, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.8, y: 50 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl border-2 border-[#FFD700]/40 bg-gradient-to-b from-[#3D1A6E] to-[#2A0A5E] p-6 shadow-2xl"
      >
        <button onClick={onClose} className="absolute right-3 top-3 text-white/50 hover:text-white">
          <X size={24} />
        </button>

        <div className="text-center mb-6">
          <motion.div
            animate={{ rotate: [0, -10, 10, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-[#FFD700] to-[#FF8C00] mb-4"
          >
            <Gift size={40} className="text-white" />
          </motion.div>
          <h2 className="text-2xl font-bold text-[#FFD700]">Günlük Hediye!</h2>
          <p className="text-sm text-[#FDF4FF]/70 mt-1">Gün {todayReward.day} - {streak} günlük seri!</p>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="flex flex-col items-center rounded-xl bg-[#FFD700]/10 p-3">
            <Coins size={28} className="text-[#FFD700] mb-1" />
            <span className="text-lg font-bold text-[#FFD700]">+{todayReward.coins}</span>
            <span className="text-xs text-[#FDF4FF]/60">Altın</span>
          </div>
          <div className="flex flex-col items-center rounded-xl bg-[#00CED1]/10 p-3">
            <Gem size={28} className="text-[#00CED1] mb-1" />
            <span className="text-lg font-bold text-[#00CED1]">+{todayReward.gems}</span>
            <span className="text-xs text-[#FDF4FF]/60">Elmas</span>
          </div>
          <div className="flex flex-col items-center rounded-xl bg-[#FF69B4]/10 p-3">
            <Zap size={28} className="text-[#FF69B4] mb-1" />
            <span className="text-lg font-bold text-[#FF69B4]">+{todayReward.energy}</span>
            <span className="text-xs text-[#FDF4FF]/60">Enerji</span>
          </div>
        </div>

        {todayReward.boosters && (
          <div className="flex justify-center gap-2 mb-4">
            {todayReward.boosters.hammer > 0 && <span className="text-lg">🔨 +{todayReward.boosters.hammer}</span>}
            {todayReward.boosters.wand > 0 && <span className="text-lg">🪄 +{todayReward.boosters.wand}</span>}
            {todayReward.boosters.shuffle > 0 && <span className="text-lg">🔀 +{todayReward.boosters.shuffle}</span>}
          </div>
        )}

        {todayReward.special && (
          <div className="mb-4 rounded-xl bg-gradient-to-r from-[#FFD700]/20 to-[#FF8C00]/20 p-3 text-center">
            <Star size={24} className="inline text-[#FFD700] mr-2" />
            <span className="font-bold text-[#FFD700]">EFSANEVI ÖDÜL!</span>
          </div>
        )}

        {/* 7-day streak indicator */}
        <div className="flex justify-center gap-1 mb-4">
          {DAILY_REWARDS.map((r, i) => (
            <div
              key={i}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                i < streak ? 'bg-[#FFD700] text-[#2A0A5E]' : i === streak ? 'bg-[#FF8C00] text-white animate-pulse' : 'bg-white/10 text-white/30'
              }`}
            >
              {i + 1}
            </div>
          ))}
        </div>

        <button
          onClick={handleClaim}
          className="w-full rounded-xl bg-gradient-to-r from-[#FFD700] to-[#FF8C00] py-3 font-bold text-[#2A0A5E] hover:scale-105 transition-transform"
        >
          🎁 Ödülü Al!
        </button>
      </motion.div>
    </motion.div>
  );
};