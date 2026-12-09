import React, { useState, useEffect } from 'react';
import { UserStats, LevelConfig } from '../types';
import { ASSETS } from '../data/mockData';
import { sounds } from '../audio';
import { Play, Sparkles, Flame, Gift, Award, Lightbulb, MessageCircle, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface HomeScreenProps {
  stats: UserStats;
  levels: LevelConfig[];
  onPlayNow: () => void;
  onOpenEvent: () => void;
  onOpenShop: () => void;
  onOpenAICoach?: (mode: 'hint' | 'coach' | 'pet') => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  stats,
  levels,
  onPlayNow,
  onOpenEvent,
  onOpenAICoach,
}) => {
  const [bunnyQuote, setBunnyQuote] = useState<string>('Ready for magical adventures in the forest? ✨');
  const [showQuote, setShowQuote] = useState<boolean>(true);

  const quotes = [
    'Ready for magical adventures in the forest? ✨',
    'Mystic eggs need your magic to hatch faster! 🥚',
    'Ember Fox is waiting to burn some obstacles! 🦊🔥',
    'Matching 4 flowers creates a Bloom Rocket! 🚀',
    'Bloom Rush tournament is live! Climb the ranks! 🏆',
    'Squishy paws make the best puzzle solvers! 🐾',
  ];

  const handleBunnyClick = () => {
    sounds.playTap();
    const nextQuote = quotes[Math.floor(Math.random() * quotes.length)];
    setBunnyQuote(nextQuote);
    setShowQuote(false);
    setTimeout(() => setShowQuote(true), 150);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const nextQuote = quotes[Math.floor(Math.random() * quotes.length)];
      setBunnyQuote(nextQuote);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full h-[calc(100dvh-168px)] mt-20 flex flex-col justify-between px-4 sm:px-6 pb-28 pt-4 overflow-hidden">
      {/* Background Environment */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-center pointer-events-none scale-105"
        style={{ backgroundImage: `url('${ASSETS.forestEnv}')` }}
      >
        <div className="absolute inset-0 bg-[#2A0A5E]/40 backdrop-blur-[2px] mix-blend-multiply" />
        {/* Floating magical orbs / dust */}
        <div className="absolute top-1/4 left-10 w-48 h-48 bg-[#d0bcff]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/3 right-8 w-64 h-64 bg-[#4EDEA3]/15 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Top Banner Area: Active Event */}
      <div className="relative z-10 w-full flex justify-between items-start gap-3">
        {/* Daily Bonus / Level Quick Peek */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-panel p-2.5 sm:p-3 rounded-2xl flex items-center gap-2.5 border border-white/20 shadow-xl"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7afac0] to-[#006c49] flex items-center justify-center shadow-inner">
            <Gift className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-[#7afac0] uppercase tracking-wider">
              Level {stats.currentLevel}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-[#FDF4FF] flex items-center gap-1">
              {levels.find((l) => l.id === stats.currentLevel)?.title || 'Sunny Glade'} <Sparkles className="w-3 h-3 text-[#FFD700]" />
            </div>
          </div>
        </motion.div>

        {/* Event Card: Bloom Rush */}
        <motion.button
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            sounds.playTap();
            onOpenEvent();
          }}
          className="glass-panel p-3 rounded-2xl flex items-center gap-3 border border-[#ffdcc5]/30 cursor-pointer shadow-xl relative overflow-hidden group text-left"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          <div className="w-11 h-11 rounded-xl bg-[#944b00] flex items-center justify-center shadow-inner border border-[#ffdcc5]/40 text-[#ffdcc5]">
            <Flame className="w-6 h-6 animate-pulse" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-[#ffdcc5] uppercase tracking-wider">
                Active Event
              </span>
              <span className="w-2 h-2 rounded-full bg-[#4EDEA3] animate-ping" />
            </div>
            <span className="text-sm font-extrabold text-white">
              Bloom Rush
            </span>
          </div>
        </motion.button>
      </div>

      {/* Center Area: Animated Mascot & Speech Bubble */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center my-2">
        {/* Speech Bubble */}
        <AnimatePresence mode="wait">
          {showQuote && (
            <motion.div
              key={bunnyQuote}
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="mb-3 px-4 py-2.5 rounded-2xl glass-panel border border-white/25 text-center max-w-xs shadow-2xl relative"
            >
              <p className="text-xs sm:text-sm font-bold text-[#FDF4FF]">
                {bunnyQuote}
              </p>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-x-6 border-x-transparent border-t-6 border-t-[#573B8A]/80" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3D Fluffy Bunny Mascot */}
        <motion.div
          onClick={handleBunnyClick}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          className="relative w-56 h-56 sm:w-64 sm:h-64 cursor-pointer select-none"
        >
          <div className="w-full h-full flex items-center justify-center animate-float z-10 relative" role="img" aria-label="Magic Bloom Mascot Bunny">
            <span className="text-[8rem] sm:text-[10rem] drop-shadow-[0_20px_35px_rgba(0,0,0,0.6)]">🐰</span>
          </div>
          {/* Ground shadow */}
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-44 h-8 bg-black/45 rounded-full blur-md z-0" />
        </motion.div>
      </div>

      {/* Bottom Area: Hero "Play Now" Button */}
      <div className="relative z-20 w-full flex flex-col items-center gap-2">
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            sounds.playTap();
            onPlayNow();
          }}
          className="squishy-btn play-btn-glow w-full max-w-xs bg-[#006c49] text-[#002113] hover:text-[#002113] py-4 sm:py-5 rounded-full flex items-center justify-center gap-3 font-extrabold text-lg sm:text-xl tracking-wide cursor-pointer transition-all shadow-2xl border border-[#7afac0]/50"
        >
          <div className="w-8 h-8 rounded-full bg-[#7afac0] flex items-center justify-center shadow-inner">
            <Play className="w-5 h-5 text-[#003822] fill-[#003822] ml-0.5" />
          </div>
          <span className="text-[#FDF4FF] text-shadow">PLAY LEVEL {stats.currentLevel}</span>
        </motion.button>

        <div className="flex items-center gap-2 text-xs font-bold text-[#d0bcff]/80">
          <Award className="w-3.5 h-3.5 text-[#FFD700]" />
          <span>Stage {stats.currentLevel}: {levels.find((l) => l.id === stats.currentLevel)?.title || 'Sunny Glade'} • {levels.find((l) => l.id === stats.currentLevel)?.moves || 20} Moves</span>
        </div>

        {/* AI Assistant Buttons */}
        {onOpenAICoach && (
          <div className="mt-1 w-full max-w-xs">
            <p className="mb-1.5 text-center text-[10px] font-bold uppercase tracking-widest text-[#d0bcff]/50">
              AI Assistant
            </p>
            <div className="flex items-center justify-center gap-2">
              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  sounds.playTap();
                  onOpenAICoach('hint');
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[#FFD700]/40 bg-[#FFD700]/10 py-2.5 text-xs font-bold text-[#FFD700] backdrop-blur-sm"
              >
                <Lightbulb className="h-4 w-4" />
                <span className="hidden sm:inline">İpucu</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  sounds.playTap();
                  onOpenAICoach('coach');
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[#9B59B6]/50 bg-[#9B59B6]/15 py-2.5 text-xs font-bold text-[#d0bcff] backdrop-blur-sm"
              >
                <MessageCircle className="h-4 w-4" />
                <span className="hidden sm:inline">AI Koç</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  sounds.playTap();
                  onOpenAICoach('pet');
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[#FF6B9D]/40 bg-[#FF6B9D]/10 py-2.5 text-xs font-bold text-[#FF9EC4] backdrop-blur-sm"
              >
                <Heart className="h-4 w-4" />
                <span className="hidden sm:inline">Pet</span>
              </motion.button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
