import React, { useState } from 'react';
import { LevelConfig, UserStats, Pet, PreLevelBoosters } from '../types';
import { sounds } from '../audio';
import { getT } from '../i18n';
import { Star, Play, X, Zap, Sparkles, Rocket, Bomb, Plus } from 'lucide-react';
import { motion } from 'motion/react';

interface LevelBriefingModalProps {
  level: LevelConfig;
  stats: UserStats;
  pets: Pet[];
  onStartLevel: (preBoosters: PreLevelBoosters) => void;
  onClose: () => void;
  onSelectPet: (petId: string) => void;
}

export const LevelBriefingModal: React.FC<LevelBriefingModalProps> = ({
  level,
  stats,
  pets,
  onStartLevel,
  onClose,
  onSelectPet,
}) => {
  const t = getT(stats.language);
  const activePet = pets.find((p) => p.id === stats.activePetId) || pets[0];
  const [preBoosters, setPreBoosters] = useState<PreLevelBoosters>({
    extraMoves: false,
    startRocket: false,
    startBomb: false,
  });

  const toggleBooster = (key: keyof PreLevelBoosters) => {
    sounds.playTap();
    setPreBoosters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.8, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="glass-panel bg-[#331566] border-2 border-white/20 rounded-3xl p-5 sm:p-6 max-w-sm w-full relative shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar"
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

        {/* Level Title & Badge */}
        <div className="text-center mb-4">
          <span className="text-xs font-black text-[#7afac0] bg-[#1c0838] px-3.5 py-1 rounded-full border border-white/10 uppercase tracking-widest">
            {t.stage} {level.id}
          </span>
          <h3 className="text-2xl font-black text-white mt-2">
            {level.title}
          </h3>
          <p className="text-xs text-[#cbc3d7]">
            {t.levelSubtitle}
          </p>
        </div>

        {/* Objectives Box */}
        <div className="bg-[#1c0838]/80 rounded-2xl p-3.5 mb-4 border border-white/10">
          <div className="text-[11px] font-black text-[#cbc3d7]/80 uppercase tracking-wider mb-2 text-center">
            {t.levelObjectives}
          </div>
          <div className="flex justify-around items-center">
            {/* Flowers */}
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#5517be] flex items-center justify-center shadow-md text-lg">
                🌸
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-black text-white">{level.targetFlowers}</span>
                <span className="text-[10px] text-[#cbc3d7]">{t.flowers}</span>
              </div>
            </div>

            {/* Crates */}
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#8B5A2B] obstacle-3d flex items-center justify-center shadow-md text-lg">
                📦
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-black text-white">{level.targetCrates}</span>
                <span className="text-[10px] text-[#cbc3d7]">{t.crates}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Companion Helper Selector */}
        <div className="mb-4">
          <div className="text-[11px] font-black text-[#d0bcff] uppercase tracking-wider mb-2 flex items-center justify-between">
            <span>{t.companionBuddy}</span>
            <span className="text-[#7afac0] text-[10px]">Lvl {activePet.level}</span>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {pets.filter((p) => p.unlocked).map((pet) => {
              const isSelected = pet.id === activePet.id;
              return (
                <button
                  key={pet.id}
                  onClick={() => {
                    sounds.playTap();
                    onSelectPet(pet.id);
                  }}
                  className={`flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#5517be] border-[#7afac0] shadow-md ring-2 ring-[#7afac0]/40'
                      : 'bg-[#1c0838]/60 border-white/10 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20">
                    <img src={pet.imageUrl} alt={pet.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="text-left text-xs font-bold text-white whitespace-nowrap pr-1">
                    {pet.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pre-Game Boosters Selection */}
        <div className="mb-5 bg-[#1c0838]/80 p-3 rounded-2xl border border-white/10">
          <span className="text-[11px] font-black text-[#cbc3d7]/80 uppercase tracking-wider block mb-2 text-center">
            {t.preBoosterTitle}
          </span>
          <div className="flex justify-around gap-2">
            {/* Start with Rocket */}
            <button
              onClick={() => toggleBooster('startRocket')}
              className={`flex-1 flex flex-col items-center p-2 rounded-xl border transition-all cursor-pointer ${
                preBoosters.startRocket
                  ? 'bg-[#ba1a1a]/40 border-[#FF4500] ring-2 ring-[#FF4500]'
                  : 'bg-white/5 border-white/10 opacity-70 hover:opacity-100'
              }`}
            >
              <Rocket className="w-5 h-5 text-[#FF4500] mb-1" />
              <span className="text-[10px] font-extrabold text-white text-center leading-tight">
                {t.startWithRocket}
              </span>
            </button>

            {/* Start with Bomb */}
            <button
              onClick={() => toggleBooster('startBomb')}
              className={`flex-1 flex flex-col items-center p-2 rounded-xl border transition-all cursor-pointer ${
                preBoosters.startBomb
                  ? 'bg-[#944b00]/40 border-[#FFD700] ring-2 ring-[#FFD700]'
                  : 'bg-white/5 border-white/10 opacity-70 hover:opacity-100'
              }`}
            >
              <Bomb className="w-5 h-5 text-[#FFD700] mb-1" />
              <span className="text-[10px] font-extrabold text-white text-center leading-tight">
                {t.startWithBomb}
              </span>
            </button>

            {/* +3 Moves */}
            <button
              onClick={() => toggleBooster('extraMoves')}
              className={`flex-1 flex flex-col items-center p-2 rounded-xl border transition-all cursor-pointer ${
                preBoosters.extraMoves
                  ? 'bg-[#006c49]/40 border-[#7afac0] ring-2 ring-[#7afac0]'
                  : 'bg-white/5 border-white/10 opacity-70 hover:opacity-100'
              }`}
            >
              <Plus className="w-5 h-5 text-[#7afac0] mb-1" />
              <span className="text-[10px] font-extrabold text-white text-center leading-tight">
                {t.plus3Moves}
              </span>
            </button>
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={() => {
            sounds.playTap();
            onStartLevel(preBoosters);
          }}
          className="w-full py-4 bg-[#006c49] text-white font-black rounded-full squishy-btn tracking-wider uppercase text-base flex items-center justify-center gap-2 cursor-pointer shadow-xl"
        >
          <Play className="w-5 h-5 fill-white ml-0.5" />
          {t.playNow} {level.id}
        </button>
      </motion.div>
    </div>
  );
};

