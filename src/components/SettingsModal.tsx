import React, { useState } from 'react';
import { UserStats, LanguageCode } from '../types';
import { sounds } from '../audio';
import { ASSETS } from '../data/mockData';
import { getT, LOCALE_OPTIONS, LOCALE_TRANSLATION_STATUS } from '../i18n';
import { Volume2, VolumeX, Music, Smartphone, X, RotateCcw, Globe, BookOpen, Heart, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';

interface SettingsModalProps {
  stats: UserStats;
  onClose: () => void;
  onUpdateStats: (newStats: Partial<UserStats>) => void;
  onResetGame: () => void;
  onOpenGuide?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  stats,
  onClose,
  onUpdateStats,
  onResetGame,
  onOpenGuide,
}) => {
  const t = getT(stats.language);
  const [showSponsor, setShowSponsor] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.8, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="glass-panel bg-[#331566] border-2 border-white/20 rounded-3xl p-6 max-w-sm w-full relative shadow-2xl"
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

        {/* Player Profile Header */}
        <div className="flex items-center gap-3.5 mb-4 pb-3 border-b border-white/10">
          <div className="w-14 h-14 rounded-full border-2 border-[#7afac0] overflow-hidden bg-[#1c0838] shadow-md">
            <img src={ASSETS.avatarWitch} alt="Avatar" className="w-full h-full object-cover" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">
              {t.forestEnchanter}
            </h3>
            <p className="text-xs font-bold text-[#7afac0]">
              {t.level} {stats.currentLevel} • {stats.stars} {t.stars} ⭐
            </p>
          </div>
        </div>

        {/* Settings Toggles */}
        <div className="flex flex-col gap-2.5 mb-5">
          {/* Language Selection */}
          <div className="flex items-center justify-between bg-[#1c0838]/80 p-3 rounded-2xl border border-white/10">
            <div className="flex items-center gap-2.5 text-white text-xs sm:text-sm font-bold">
              <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-[#7afac0]" />
              <span>{t.language}</span>
            </div>
            <select
              value={stats.language}
              onChange={(e) => { sounds.playTap(); onUpdateStats({ language: e.target.value as LanguageCode }); }}
              className="bg-[#331566] text-white border border-white/10 rounded-xl px-2.5 py-1.5 text-xs font-bold"
              aria-label={t.language}
            >
              {LOCALE_OPTIONS.map(option => (
                <option key={option.code} value={option.code}>
                  {option.label}{LOCALE_TRANSLATION_STATUS[option.code] === 'native_review_pending' ? ' (native onay bekliyor)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Sound FX */}
          <div className="flex items-center justify-between bg-[#1c0838]/80 p-3 rounded-2xl border border-white/10">
            <div className="flex items-center gap-2.5 text-white text-xs sm:text-sm font-bold">
              {stats.soundEnabled ? <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#7afac0]" /> : <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-[#ba1a1a]" />}
              <span>{t.soundEffects}</span>
            </div>
            <button
              onClick={() => {
                const next = !stats.soundEnabled;
                sounds.setSoundEnabled(next);
                onUpdateStats({ soundEnabled: next });
              }}
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                stats.soundEnabled ? 'bg-[#7afac0]' : 'bg-gray-600'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  stats.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Magical Music */}
          <div className="flex items-center justify-between bg-[#1c0838]/80 p-3 rounded-2xl border border-white/10">
            <div className="flex items-center gap-2.5 text-white text-xs sm:text-sm font-bold">
              <Music className="w-4 h-4 sm:w-5 sm:h-5 text-[#d0bcff]" />
              <span>{t.bgmChimes}</span>
            </div>
            <button
              onClick={() => {
                const next = !stats.musicEnabled;
                sounds.setMusicEnabled(next);
                onUpdateStats({ musicEnabled: next });
              }}
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                stats.musicEnabled ? 'bg-[#7afac0]' : 'bg-gray-600'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  stats.musicEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Vibrations / Haptics */}
          <div className="flex items-center justify-between bg-[#1c0838]/80 p-3 rounded-2xl border border-white/10">
            <div className="flex items-center gap-2.5 text-white text-xs sm:text-sm font-bold">
              <Smartphone className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFD700]" />
              <span>{t.hapticFeedback}</span>
            </div>
            <button
              onClick={() => {
                onUpdateStats({ vibrationsEnabled: !stats.vibrationsEnabled });
              }}
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                stats.vibrationsEnabled ? 'bg-[#7afac0]' : 'bg-gray-600'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  stats.vibrationsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2">
          {onOpenGuide && (
            <button
              onClick={() => {
                sounds.playTap();
                onOpenGuide();
              }}
              className="w-full py-2.5 bg-[#5517be] hover:bg-[#6d3bd7] text-white text-xs font-bold rounded-xl border border-white/10 flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              <BookOpen className="w-4 h-4" />
              {t.howToPlay}
            </button>
          )}

          {/* Sponsor — sözleşme yalnızca bu düğmenin içinde */}
          <button
            onClick={() => { sounds.playTap(); setShowSponsor(true); }}
            className="w-full py-2 bg-[#a855f7]/20 hover:bg-[#a855f7]/30 text-[#e9d5ff] text-xs font-bold rounded-xl border border-[#a855f7]/40 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5" />
            {stats.language === 'tr' ? 'Sponsor sözleşmesi' : 'Sponsor agreement'}
          </button>

          <button
            onClick={() => {
              if (confirm('Reset your progress and restart from Level 1?')) {
                onResetGame();
                onClose();
              }
            }}
            className="w-full py-2 bg-red-950/60 hover:bg-red-900/60 text-red-300 text-xs font-bold rounded-xl border border-red-500/30 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.resetDemo}
          </button>
        </div>
      {showSponsor && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#05020f]/92 p-6 rounded-3xl">
          <div className="w-full max-w-sm bg-[#331566] border-2 border-[#a855f7] rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm text-white">{stats.language === 'tr' ? 'Etik Sponsorluk Sözleşmesi' : 'Ethical Sponsorship Agreement'}</h3>
              <button onClick={() => setShowSponsor(false)} aria-label="Kapat" className="text-white/70 hover:text-white"><X size={18} /></button>
            </div>
            <p className="text-[11px] text-white/70 leading-relaxed">
              {stats.language === 'tr'
                ? 'Oyun ücretsiz ve reklamsızdır. Gönüllü sponsorluk Pocketsflow, Shopier, Kelviq ve Gumroad üzerinden alınır. Sözleşme onayı olmadan ödeme başlatılmaz; "ödendi" durumu yalnızca sağlayıcı doğrulamasıyla kaydedilir.'
                : 'The game is free and ad-free. Voluntary sponsorship is handled via Pocketsflow, Shopier, Kelviq and Gumroad. Checkout requires agreement consent; "paid" status is recorded only after provider verification.'}
            </p>
            <div className="flex flex-col gap-2">
              <a href="/sponsor.html" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#1a1408] bg-gradient-to-r from-[#d4af37] to-[#ffd700] rounded-xl py-2.5">
                {stats.language === 'tr' ? 'Sözleşmeyi onayla ve destek ol' : 'Accept agreement & sponsor'}
                <ExternalLink size={13} />
              </a>
              <a href="/sponsor-agreement.html" target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-bold text-[#fbbf24] underline">
                {stats.language === 'tr' ? 'Tam sözleşmeyi oku →' : 'Read full agreement →'}
              </a>
            </div>
          </div>
        </div>
      )}
      </motion.div>
    </div>
  );
};

