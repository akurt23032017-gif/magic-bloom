import React, { useState, useEffect } from 'react';
import { UserStats } from '../types';
import { ASSETS } from '../data/mockData';
import { sounds } from '../audio';
import { getT } from '../i18n';
import { Settings, Sparkles, Star, Zap, Gem, Disc, BookOpen, Trophy } from 'lucide-react';
import { UserMenu, type SessionUser } from './UserMenu';

interface TopAppBarProps {
  stats: UserStats;
  onOpenSettings: () => void;
  onOpenShop: () => void;
  onOpenSpin?: () => void;
  onOpenGuide?: () => void;
  onOpenLeaderboard?: () => void;
  title?: string;
  showCurrencies?: boolean;
  user?: SessionUser | null;
  onRequireAuth?: () => void;
  onUserChange?: (user: SessionUser | null) => void;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  stats,
  onOpenSettings,
  onOpenShop,
  onOpenSpin,
  onOpenGuide,
  onOpenLeaderboard,
  title = 'Magic Bloom',
  showCurrencies = true,
  user = null,
  onRequireAuth,
  onUserChange,
}) => {
  const t = getT(stats.language);
  const [regenCountdown, setRegenCountdown] = useState<string>('');

  useEffect(() => {
    const updateCountdown = () => {
      if (stats.energy >= stats.maxEnergy) {
        setRegenCountdown(t.fullStamina);
        return;
      }
      const elapsed = Math.floor((Date.now() - stats.lastEnergyTimestamp) / 1000);
      const regenPeriod = 300; // 5 minutes per energy
      const remaining = Math.max(0, regenPeriod - (elapsed % regenPeriod));
      const mins = Math.floor(remaining / 60);
      const secs = remaining % 60;
      setRegenCountdown(`${mins}:${secs < 10 ? '0' : ''}${secs}`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [stats.energy, stats.maxEnergy, stats.lastEnergyTimestamp, t.fullStamina]);

  return (
    <header className="fixed top-0 left-0 right-0 h-20 z-50 px-3 sm:px-6 flex items-center justify-between bg-[#331566]/85 backdrop-blur-xl border-b-2 border-white/10 shadow-lg shadow-[#5517be]/20 rounded-b-2xl transition-all">
      {/* Left: Avatar & Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={() => {
            sounds.playTap();
            onOpenSettings();
          }}
          className="relative group cursor-pointer focus:outline-none"
          title="Player Profile"
        >
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-[#d0bcff] overflow-hidden bg-[#573B8A] shadow-md shadow-black/40 group-hover:scale-105 active:scale-95 transition-transform">
            <img
              src={ASSETS.avatarWitch}
              alt="Player Avatar"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-[#7afac0] text-[#002113] rounded-full flex items-center justify-center text-[10px] font-bold border-2 border-[#2A0A5E]">
            {stats.currentLevel}
          </div>
        </button>

        {showCurrencies && (
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Stars */}
            <div className="glass-panel px-2 sm:px-2.5 py-1 rounded-full flex items-center gap-1 border border-white/15">
              <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFD700] fill-[#FFD700]" />
              <span className="text-[11px] sm:text-xs font-bold text-[#FDF4FF] tracking-wide">
                {stats.stars.toLocaleString()}
              </span>
            </div>

            {/* Gems */}
{/* Leaderboard button */}
        {onOpenLeaderboard && (
          <button
            onClick={() => {
              sounds.playTap();
              onOpenLeaderboard();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl glass-panel flex items-center justify-center text-[#FFD700] hover:text-[#FFD700] hover:scale-105 active:scale-95 transition-all border border-[#FFD700]/30 cursor-pointer"
            title="Liderlik Tablosu"
          >
            <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        )}

        <button
          onClick={() => {
            sounds.playTap();
            onOpenSettings();
          }}
              className="glass-panel px-2 sm:px-2.5 py-1 rounded-full flex items-center gap-1 border border-white/15 hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
              title="Add Gems"
            >
              <Gem className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#ADC6FF] fill-[#ADC6FF]" />
              <span className="text-[11px] sm:text-xs font-bold text-[#7afac0]">
                {stats.gems}
              </span>
              <span className="w-3.5 h-3.5 bg-[#4EDEA3] text-[#002113] rounded-full flex items-center justify-center text-[10px] font-black leading-none ml-0.5">
                +
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Center: Brand Title */}
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1 pointer-events-none">
        <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-[#d0bcff] drop-shadow-[0_2px_8px_rgba(208,188,255,0.4)] whitespace-nowrap">
          {title}
        </h1>
      </div>

      {/* Right: Energy, Lucky Spin, Guide & Settings */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {showCurrencies && (
          <div
            className="hidden sm:flex flex-col items-center glass-panel px-2.5 py-0.5 rounded-2xl border border-white/15 cursor-pointer hover:bg-white/10"
            onClick={() => onOpenShop()}
            title="Energy Stamina"
          >
            <div className="flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-[#FFD700] fill-[#FFD700]" />
              <span className="text-xs font-black text-white">
                {stats.energy}/{stats.maxEnergy}
              </span>
            </div>
            <span className="text-[9px] text-[#cbc3d7] font-semibold">
              {regenCountdown}
            </span>
          </div>
        )}

        {/* Lucky Spin Button */}
        {onOpenSpin && (
          <button
            onClick={() => {
              sounds.playTap();
              onOpenSpin();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#944b00] border border-[#ffdcc5]/40 flex items-center justify-center text-[#ffdcc5] hover:scale-105 active:scale-95 transition-transform shadow-md cursor-pointer"
            title={t.luckySpin}
          >
            <Disc className="w-5 h-5 animate-spin text-[#FFD700]" style={{ animationDuration: '8s' }} />
          </button>
        )}

        {/* How to play / Guide button */}
        {onOpenGuide && (
          <button
            onClick={() => {
              sounds.playTap();
              onOpenGuide();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl glass-panel flex items-center justify-center text-[#d0bcff] hover:text-white hover:scale-105 active:scale-95 transition-all border border-white/15 cursor-pointer"
            title={t.howToPlay}
          >
            <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        )}

        <button
          onClick={() => {
            sounds.playTap();
            onOpenSettings();
          }}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl glass-panel flex items-center justify-center text-[#d0bcff] hover:text-white hover:scale-105 active:translate-y-1 transition-all border border-white/15 cursor-pointer"
          title="Game Settings"
        >
          <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* User menu (login / profile / logout) */}
        {onRequireAuth && (
          <UserMenu
            user={user}
            language={stats.language}
            onRequireAuth={onRequireAuth}
            onUserChange={(u) => onUserChange?.(u)}
          />
        )}
      </div>
    </header>
  );
};

