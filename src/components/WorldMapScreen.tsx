import React, { useEffect, useRef } from 'react';
import { LevelConfig, UserStats } from '../types';
import { ASSETS } from '../data/mockData';
import { sounds } from '../audio';
import { Star, Lock, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface WorldMapScreenProps {
  stats: UserStats;
  levels: LevelConfig[];
  onSelectLevel: (level: LevelConfig) => void;
}

export const WorldMapScreen: React.FC<WorldMapScreenProps> = ({
  stats,
  levels,
  onSelectLevel,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const currentLevelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auto-scroll to center current level
    if (containerRef.current && currentLevelRef.current) {
      setTimeout(() => {
        if (containerRef.current && currentLevelRef.current) {
          const containerHeight = containerRef.current.clientHeight;
          const currentTop = currentLevelRef.current.offsetTop;
          containerRef.current.scrollTo({
            top: currentTop - containerHeight / 2 + 50,
            behavior: 'smooth',
          });
        }
      }, 100);
    }
  }, [stats.currentLevel]);

  // Coordinates mapping for level nodes (bottom to top, percentage coordinates)
  const nodePositions = [
    { level: 1, bottom: 80, left: 48 },
    { level: 2, bottom: 180, left: 68 },
    { level: 3, bottom: 280, left: 36 },
    { level: 4, bottom: 380, left: 22 },
    { level: 5, bottom: 480, left: 48 },
    { level: 6, bottom: 580, left: 68 },
    { level: 7, bottom: 680, left: 36 },
    { level: 8, bottom: 780, left: 24 },
    { level: 9, bottom: 880, left: 48 },
    { level: 10, bottom: 980, left: 66 },
    { level: 11, bottom: 1080, left: 38 },
    { level: 12, bottom: 1180, left: 22 },
    { level: 13, bottom: 1280, left: 52 },
    { level: 14, bottom: 1380, left: 72 },
    { level: 15, bottom: 1480, left: 46 },
  ];

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[calc(100dvh-80px)] mt-20 overflow-y-auto no-scrollbar pb-32 select-none"
    >
      {/* 1800px World Map Canvas */}
      <div className="relative w-full h-[1800px] overflow-hidden max-w-lg mx-auto bg-[#1c0838]">
        {/* Background Painted Forest Map Asset */}
        <div
          className="absolute inset-0 w-full h-full bg-cover bg-center"
          style={{ backgroundImage: `url('${ASSETS.mapBg}')` }}
        >
          {/* Ambient Lighting Overlays */}
          <div className="absolute inset-0 bg-[#2A0A5E]/30 mix-blend-multiply" />
        </div>

        {/* Ambient Glows */}
        <div className="absolute top-40 left-6 w-64 h-64 bg-[#6d3bd7]/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-60 right-8 w-80 h-80 bg-[#006c49]/20 rounded-full blur-3xl pointer-events-none" />

        {/* Sinuous Path SVG */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          preserveAspectRatio="none"
          viewBox="0 0 100 1800"
        >
          <path
            d="M 48,1720 Q 75,1650 68,1620 T 36,1520 T 22,1420 T 48,1320 T 68,1220 T 36,1120 T 24,1020 T 48,920 T 66,820 T 38,720 T 22,620 T 52,520 T 72,420 T 46,320"
            fill="none"
            stroke="rgba(255, 255, 255, 0.3)"
            strokeDasharray="8 8"
            strokeLinecap="round"
            strokeWidth="3"
          />
        </svg>

        {/* Landmarks */}
        {/* Crystal Fountain */}
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="absolute top-[950px] right-[4%] w-44 h-44 z-20 cursor-pointer pointer-events-auto group"
          title="Crystal Fountain"
        >
          <div
            className="w-full h-full bg-contain bg-no-repeat bg-center drop-shadow-[0_10px_25px_rgba(78,222,163,0.5)]"
            style={{ backgroundImage: `url('${ASSETS.crystalFountain}')` }}
          />
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 glass-panel px-2.5 py-1 rounded-full text-[10px] font-extrabold text-[#7afac0] border border-[#7afac0]/40 whitespace-nowrap shadow-lg">
            Crystal Fountain ✨
          </div>
        </motion.div>

        {/* Ancient Oak Tree */}
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="absolute top-[300px] left-[2%] w-52 h-52 z-20 cursor-pointer pointer-events-auto group"
          title="Ancient Oak"
        >
          <div
            className="w-full h-full bg-contain bg-no-repeat bg-center drop-shadow-[0_15px_35px_rgba(208,188,255,0.4)]"
            style={{ backgroundImage: `url('${ASSETS.ancientOak}')` }}
          />
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 glass-panel px-2.5 py-1 rounded-full text-[10px] font-extrabold text-[#d0bcff] border border-[#d0bcff]/40 whitespace-nowrap shadow-lg">
            Ancient Oak 🌳
          </div>
        </motion.div>

        {/* Level Nodes */}
        {nodePositions.map((pos) => {
          const levelData = levels.find((l) => l.id === pos.level) || {
            id: pos.level,
            title: `Level ${pos.level}`,
            targetFlowers: 15 + pos.level * 2,
            targetCrates: pos.level * 2,
            moves: 25,
            rewards: { stars: 3, gems: 20 + pos.level * 5, coins: 200 + pos.level * 100 },
            starsEarned: pos.level < stats.currentLevel ? 3 : 0,
            unlocked: pos.level <= stats.currentLevel,
            completed: pos.level < stats.currentLevel,
            highScore: pos.level < stats.currentLevel ? 15000 + pos.level * 2000 : 0,
          };

          const isCurrent = pos.level === stats.currentLevel;
          const isCompleted = pos.level < stats.currentLevel;
          const isLocked = pos.level > stats.currentLevel;

          return (
            <div
              key={pos.level}
              ref={isCurrent ? currentLevelRef : null}
              style={{ bottom: `${pos.bottom}px`, left: `${pos.left}%` }}
              className={`absolute -translate-x-1/2 z-30 flex flex-col items-center select-none ${
                isCurrent ? 'z-40' : ''
              }`}
            >
              {/* "Play" Floating Badge for Current Level */}
              {isCurrent && (
                <motion.div
                  initial={{ y: -5, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ repeat: Infinity, repeatType: 'reverse', duration: 1 }}
                  className="mb-1.5 bg-[#331566]/90 px-3 py-1 rounded-full text-[#7afac0] text-xs font-black border border-[#7afac0]/50 whitespace-nowrap backdrop-blur-md shadow-lg shadow-[#006c49]/40 flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-[#FFD700]" />
                  Play
                </motion.div>
              )}

              {/* Node Button */}
              {isCurrent ? (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    sounds.playTap();
                    onSelectLevel(levelData);
                  }}
                  className="w-20 h-20 rounded-full border-[3.5px] border-white node-current text-[#003822] font-black text-2xl flex items-center justify-center relative cursor-pointer squishy-btn shadow-2xl z-10"
                >
                  {pos.level}
                  {/* Top glass highlight reflection */}
                  <div className="absolute inset-x-2 top-1.5 h-6 bg-white/30 rounded-t-full pointer-events-none" />
                </motion.button>
              ) : isCompleted ? (
                <motion.button
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => {
                    sounds.playTap();
                    onSelectLevel(levelData);
                  }}
                  className="w-14 h-14 rounded-full border-2 border-white/80 node-completed text-[#330c69] font-bold flex items-center justify-center relative cursor-pointer shadow-lg active:scale-95 transition-transform"
                >
                  <div className="flex flex-col items-center">
                    <Star className="w-5 h-5 text-[#FFD700] fill-[#FFD700] drop-shadow-sm" />
                  </div>
                </motion.button>
              ) : (
                <button
                  disabled={isLocked}
                  className="w-14 h-14 rounded-full border-2 border-[#7b7486]/50 node-locked text-[#cbc3d7]/60 font-bold flex items-center justify-center cursor-not-allowed opacity-80"
                >
                  <Lock className="w-5 h-5 text-[#cbc3d7]/70" />
                </button>
              )}

              {/* Level Number Label */}
              <div className="mt-1 font-bold text-xs text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-wide">
                {pos.level}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
