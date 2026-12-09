import React from 'react';
import { UserStats } from '../types';
import { sounds } from '../audio';
import { Flame, Trophy, Star, Sparkles, X, Gift, Crown, Clock } from 'lucide-react';
import { motion } from 'motion/react';

interface EventModalProps {
  stats: UserStats;
  onClose: () => void;
  onPlayEvent: () => void;
}

export const EventModal: React.FC<EventModalProps> = ({
  stats,
  onClose,
  onPlayEvent,
}) => {
  const leaderboard = [
    { rank: 1, name: 'Luna Starweaver', score: '48,200', reward: '500 💎 + Epic Pet' },
    { rank: 2, name: 'Sylva Moonwhisper', score: '42,150', reward: '300 💎' },
    { rank: 3, name: 'You (Enchanter)', score: '38,900', reward: '200 💎 + Booster', isUser: true },
    { rank: 4, name: 'Bramble Fox', score: '34,100', reward: '100 💎' },
    { rank: 5, name: 'Pip The Sprite', score: '29,800', reward: '50 💎' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.8, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="glass-panel bg-[#331566] border-2 border-[#ffdcc5]/40 rounded-3xl p-6 max-w-sm w-full relative shadow-2xl"
      >
        {/* Close Button */}
        <button
          onClick={() => {
            sounds.playTap();
            onClose();
          }}
          className="absolute top-4 right-4 w-9 h-9 rounded-full glass-panel flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Event Header */}
        <div className="flex flex-col items-center text-center mt-1 mb-4">
          <div className="w-16 h-16 rounded-2xl bg-[#944b00] flex items-center justify-center shadow-lg border border-[#ffdcc5]/40 mb-2">
            <Flame className="w-9 h-9 text-[#ffdcc5] animate-pulse" />
          </div>
          <span className="text-xs font-black text-[#ffdcc5] uppercase tracking-widest flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> 2 Days 14 Hours Left
          </span>
          <h3 className="text-2xl font-black text-white mt-1">
            Bloom Rush Tournament
          </h3>
          <p className="text-xs text-[#cbc3d7] mt-0.5">
            Collect magical blooms across puzzle stages to climb the leaderboard!
          </p>
        </div>

        {/* Leaderboard */}
        <div className="bg-[#1c0838]/90 rounded-2xl p-3.5 mb-5 border border-white/10 flex flex-col gap-2">
          <div className="text-[10px] font-black text-[#cbc3d7]/70 uppercase tracking-wider mb-1">
            CURRENT STANDINGS
          </div>
          {leaderboard.map((player) => (
            <div
              key={player.rank}
              className={`flex items-center justify-between p-2 rounded-xl text-xs font-bold ${
                player.isUser
                  ? 'bg-[#5517be] border border-[#7afac0] text-white'
                  : 'bg-white/5 text-[#cbc3d7]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-5 text-center font-black text-[#7afac0]">
                  #{player.rank}
                </span>
                <span className={player.isUser ? 'text-[#7afac0] font-black' : ''}>
                  {player.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-white font-extrabold">{player.score}</span>
                <span className="text-[10px] text-[#FFD700]">🏆</span>
              </div>
            </div>
          ))}
        </div>

        {/* Action Button */}
        <button
          onClick={() => {
            sounds.playTap();
            onClose();
            onPlayEvent();
          }}
          className="w-full py-4 bg-[#7afac0] text-[#003822] font-black rounded-full squishy-btn tracking-wider uppercase text-sm flex items-center justify-center gap-2 cursor-pointer shadow-xl"
        >
          <Sparkles className="w-4 h-4 fill-[#003822]" />
          Join Rush & Play Stage
        </button>
      </motion.div>
    </div>
  );
};
