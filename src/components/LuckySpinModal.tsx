import React, { useState } from 'react';
import { UserStats } from '../types';
import { getT } from '../i18n';
import { sounds } from '../audio';
import { Sparkles, X, Gift, Zap, Gem, Coins, Wrench, Crown } from 'lucide-react';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';

interface LuckySpinModalProps {
  stats: UserStats;
  onClose: () => void;
  onUpdateStats: (newStats: Partial<UserStats>) => void;
}

interface WheelSegment {
  label: string;
  sub: string;
  color: string;
  icon: string;
  reward: {
    gems?: number;
    coins?: number;
    hammer?: number;
    wand?: number;
    energy?: number;
  };
}

export const LuckySpinModal: React.FC<LuckySpinModalProps> = ({
  stats,
  onClose,
  onUpdateStats,
}) => {
  const t = getT(stats.language);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [prizeWon, setPrizeWon] = useState<WheelSegment | null>(null);

  const segments: WheelSegment[] = [
    { label: '+100 💎', sub: 'Gems', color: '#5517be', icon: '💎', reward: { gems: 100 } },
    { label: '+500 🪙', sub: 'Coins', color: '#944b00', icon: '🪙', reward: { coins: 500 } },
    { label: '+1 🔨', sub: 'Hammer', color: '#006c49', icon: '🔨', reward: { hammer: 1 } },
    { label: '+10 ⚡', sub: 'Energy', color: '#ba1a1a', icon: '⚡', reward: { energy: 10 } },
    { label: '+250 💎', sub: 'Jackpot', color: '#880e4f', icon: '👑', reward: { gems: 250 } },
    { label: '+1000 🪙', sub: 'Big Coins', color: '#b26a00', icon: '💰', reward: { coins: 1000 } },
    { label: '+1 🪄', sub: 'Wand', color: '#4a148c', icon: '🪄', reward: { wand: 1 } },
    { label: '+5 ⚡', sub: 'Energy', color: '#004d40', icon: '✨', reward: { energy: 5 } },
  ];

  const handleSpin = () => {
    if (spinning) return;
    sounds.playRocket();
    setSpinning(true);
    setPrizeWon(null);

    const randomIndex = Math.floor(Math.random() * segments.length);
    const segmentAngle = 360 / segments.length;
    const targetAngle = 360 * 5 + (360 - randomIndex * segmentAngle - segmentAngle / 2);

    setRotation((prev) => prev + targetAngle);

    setTimeout(() => {
      sounds.playVictory();
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
      const won = segments[randomIndex];
      setPrizeWon(won);
      setSpinning(false);

      // Apply reward
      onUpdateStats({
        lastSpinTimestamp: Date.now(),
        gems: stats.gems + (won.reward.gems || 0),
        coins: stats.coins + (won.reward.coins || 0),
        energy: Math.min(stats.maxEnergy, stats.energy + (won.reward.energy || 0)),
        boosters: {
          ...stats.boosters,
          hammer: stats.boosters.hammer + (won.reward.hammer || 0),
          wand: stats.boosters.wand + (won.reward.wand || 0),
        },
      });
    }, 4200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.8, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="glass-panel bg-[#331566] border-2 border-[#FFD700]/50 rounded-3xl p-5 sm:p-6 max-w-sm w-full relative shadow-2xl flex flex-col items-center text-center"
      >
        {/* Close Button */}
        <button
          onClick={() => {
            sounds.playTap();
            onClose();
          }}
          className="absolute top-4 right-4 w-9 h-9 rounded-full glass-panel flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all cursor-pointer z-20"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-5 h-5 text-[#FFD700]" />
          <h3 className="text-xl sm:text-2xl font-black text-white">{t.luckySpin}</h3>
        </div>
        <p className="text-xs text-[#cbc3d7] mb-4">
          {t.freeDailySpin}
        </p>

        {/* Spinner Wheel Container */}
        <div className="relative w-64 h-64 my-2 flex items-center justify-center">
          {/* Outer Wheel Rim */}
          <div className="absolute inset-0 rounded-full border-4 border-[#FFD700] shadow-[0_0_25px_rgba(255,215,0,0.4)] pointer-events-none z-10" />

          {/* Top Pointer Needle */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-8 z-20 flex flex-col items-center">
            <div className="w-0 h-0 border-x-8 border-x-transparent border-t-12 border-t-[#ba1a1a] drop-shadow-md" />
          </div>

          {/* Rotating Wheel */}
          <motion.div
            animate={{ rotate: rotation }}
            transition={{ duration: 4, ease: [0.15, 0.9, 0.2, 1] }}
            className="w-full h-full rounded-full overflow-hidden relative shadow-inner bg-[#1c0838]"
          >
            {segments.map((seg, i) => {
              const angle = (360 / segments.length) * i;
              return (
                <div
                  key={i}
                  style={{
                    transform: `rotate(${angle}deg)`,
                    transformOrigin: '50% 50%',
                  }}
                  className="absolute inset-0 flex items-start justify-center pt-2.5"
                >
                  <div
                    style={{
                      transform: 'translateY(15px)',
                    }}
                    className="flex flex-col items-center text-center select-none"
                  >
                    <span className="text-lg drop-shadow-md">{seg.icon}</span>
                    <span className="text-[10px] font-black text-white uppercase tracking-tighter drop-shadow-md">
                      {seg.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </motion.div>

          {/* Center Hub */}
          <div className="absolute w-14 h-14 rounded-full bg-gradient-to-tr from-[#FFD700] to-[#ffdcc5] flex items-center justify-center z-10 shadow-lg border-2 border-[#1c0838]">
            <Sparkles className="w-6 h-6 text-[#301400]" />
          </div>
        </div>

        {/* Won Prize Banner */}
        {prizeWon && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full bg-[#006c49] p-2.5 rounded-2xl border border-[#7afac0] text-center my-2 text-white font-extrabold text-sm"
          >
            🎉 {stats.language === 'tr' ? 'Kazandın:' : 'You Won:'} {prizeWon.label}!
          </motion.div>
        )}

        {/* Action Button */}
        <button
          disabled={spinning}
          onClick={handleSpin}
          className={`w-full mt-3 py-4 rounded-full font-black text-sm uppercase tracking-wider cursor-pointer shadow-xl ${
            spinning
              ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
              : 'bg-[#FFD700] text-[#301400] squishy-btn-gold'
          }`}
        >
          {spinning ? '...' : t.spinNow}
        </button>
      </motion.div>
    </div>
  );
};
