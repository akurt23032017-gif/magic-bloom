import React, { useState } from 'react';
import { Pet, UserStats } from '../types';
import { ASSETS } from '../data/mockData';
import { sounds } from '../audio';
import { Star, Lock, Sparkles, Zap, ChevronRight, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';

interface PetsScreenProps {
  stats: UserStats;
  pets: Pet[];
  onUpdateStats: (newStats: Partial<UserStats>) => void;
  onSelectPet: (pet: Pet) => void;
  onUnlockPet: (petId: string) => void;
}

export const PetsScreen: React.FC<PetsScreenProps> = ({
  stats,
  pets,
  onUpdateStats,
  onSelectPet,
  onUnlockPet,
}) => {
  const [filter, setFilter] = useState<'All' | 'Epic' | 'Rare' | 'Common'>('All');
  const [isHatchingAnimation, setIsHatchingAnimation] = useState<boolean>(false);
  const [hatchedPet, setHatchedPet] = useState<Pet | null>(null);

  const unlockedCount = pets.filter((p) => p.unlocked).length;
  const filteredPets = pets.filter((p) => {
    if (filter === 'All') return true;
    return p.rarity === filter;
  });

  const handleSpeedUp = () => {
    if (stats.gems < 50 && stats.eggProgress < 100) {
      sounds.playTap();
      alert('Not enough gems! Visit the shop or beat levels to earn gems.');
      return;
    }

    sounds.playSpeedUp();
    const newGems = stats.eggProgress < 100 ? stats.gems - 50 : stats.gems;
    onUpdateStats({ eggProgress: 100, gems: newGems });
  };

  const handleHatchEgg = () => {
    sounds.playEggCrack();
    setIsHatchingAnimation(true);

    // Pick a locked pet to unlock or upgrade
    const locked = pets.find((p) => !p.unlocked);
    const targetPet = locked || pets[0];

    setTimeout(() => {
      sounds.playHatchFanfare();
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
      if (locked) {
        onUnlockPet(locked.id);
      }
      setHatchedPet(targetPet);
      setIsHatchingAnimation(false);
      onUpdateStats({ eggProgress: 15 });
    }, 1800);
  };

  return (
    <div className="relative w-full min-h-[calc(100dvh-168px)] mt-20 px-4 sm:px-6 pb-28 pt-2 max-w-2xl mx-auto flex flex-col gap-6">
      {/* Incubation Section */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel bg-[#331566]/60 rounded-3xl p-4 sm:p-5 relative overflow-hidden border border-white/20 shadow-2xl"
      >
        {/* Background glow orb */}
        <div className="absolute -right-10 -top-10 w-44 h-44 bg-[#6d3bd7]/30 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-4 mb-4 relative z-10">
          {/* Glowing Egg Orb */}
          <div
            onClick={() => {
              if (stats.eggProgress >= 100) {
                handleHatchEgg();
              } else {
                sounds.playEggCrack();
              }
            }}
            className={`w-22 h-22 sm:w-24 sm:h-24 rounded-full bg-[#1c0838] flex items-center justify-center p-2 shadow-inner border-2 ${
              stats.eggProgress >= 100 ? 'border-[#7afac0] animate-bounce cursor-pointer' : 'border-white/20'
            } relative cursor-pointer group`}
          >
            <img
              src={ASSETS.mysticEgg}
              alt="Mystic Egg"
              className={`w-full h-full object-contain drop-shadow-[0_10px_20px_rgba(208,188,255,0.4)] ${
                isHatchingAnimation ? 'animate-wobble scale-110' : 'animate-float-subtle group-hover:scale-105'
              } transition-transform`}
            />
            {stats.eggProgress >= 100 && (
              <span className="absolute -top-1 -right-1 bg-[#4EDEA3] text-[#002113] text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                Ready!
              </span>
            )}
          </div>

          {/* Incubation Info & Progress Bar */}
          <div className="flex-grow">
            <div className="flex justify-between items-end mb-2">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#d0bcff] flex items-center gap-1.5">
                  Mystic Egg <Sparkles className="w-4 h-4 text-[#FFD700]" />
                </h2>
                <p className="text-xs sm:text-sm font-medium text-[#cbc3d7]/80">
                  {stats.eggProgress >= 100 ? 'Egg is vibrating! Tap to hatch!' : 'Hatching in progress...'}
                </p>
              </div>
              <span className="text-sm font-black text-[#7afac0]">
                {stats.eggProgress}%
              </span>
            </div>

            {/* Progress Trench Bar */}
            <div className="h-4 sm:h-5 rounded-full progress-trench w-full overflow-hidden p-0.5">
              <div
                className="h-full rounded-full progress-fill transition-all duration-500"
                style={{ width: `${stats.eggProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Speed Up / Hatch Button */}
        {stats.eggProgress >= 100 ? (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleHatchEgg}
            className="w-full bg-[#006c49] text-white rounded-full py-3.5 sm:py-4 font-black text-sm sm:text-base squishy-btn z-10 relative cursor-pointer tracking-wider uppercase flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5 text-[#FFD700] animate-spin" />
            Hatch Mystic Egg Now!
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleSpeedUp}
            className="w-full bg-[#7afac0] text-[#003822] rounded-full py-3 sm:py-3.5 font-black text-xs sm:text-sm squishy-btn z-10 relative cursor-pointer tracking-wide flex items-center justify-center gap-2 shadow-lg"
          >
            <Zap className="w-4 h-4 fill-[#003822]" />
            Speed Up (50 Gems)
          </motion.button>
        )}
      </motion.section>

      {/* Collection Grid Section */}
      <section className="flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#FDF4FF] tracking-tight">
              My Pets
            </h3>
            <span className="text-xs font-bold text-[#d0bcff] bg-[#331566] px-3 py-1 rounded-full border border-white/10 shadow-sm">
              {unlockedCount} / {pets.length} Collected
            </span>
          </div>

          {/* Filter Pills */}
          <div className="flex gap-1 bg-[#1d0a3d]/80 p-1 rounded-xl border border-white/10 text-[11px] font-bold">
            {(['All', 'Epic', 'Rare', 'Common'] as const).map((r) => (
              <button
                key={r}
                onClick={() => {
                  sounds.playTap();
                  setFilter(r);
                }}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  filter === r
                    ? 'bg-[#7afac0] text-[#002113] font-black'
                    : 'text-[#cbc3d7]/70 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Pet Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {filteredPets.map((pet) => {
            const isEquipped = stats.activePetId === pet.id;
            const rarityClass =
              pet.rarity === 'Epic'
                ? 'rarity-epic'
                : pet.rarity === 'Rare'
                ? 'rarity-rare'
                : 'rarity-common';

            if (!pet.unlocked) {
              return (
                <div
                  key={pet.id}
                  onClick={() => {
                    sounds.playTap();
                    alert(`Unlock ${pet.name} by hatching Mystic Eggs!`);
                  }}
                  className="glass-panel bg-[#331566]/40 rounded-2xl p-4 flex flex-col items-center justify-center opacity-60 border-2 border-dashed border-white/20 min-h-[220px] cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <div className="w-16 h-16 rounded-full bg-[#1c0838] flex items-center justify-center mb-3 shadow-inner border border-white/10">
                    <Lock className="w-7 h-7 text-[#cbc3d7]/50" />
                  </div>
                  <h4 className="font-extrabold text-sm text-[#cbc3d7]/70">
                    {pet.name}
                  </h4>
                  <span className="text-[10px] font-bold text-[#d0bcff]/60 uppercase tracking-widest mt-1">
                    {pet.rarity}
                  </span>
                </div>
              );
            }

            return (
              <motion.div
                key={pet.id}
                whileHover={{ scale: 1.03, y: -4 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  sounds.playTap();
                  onSelectPet(pet);
                }}
                className={`glass-panel bg-[#331566]/60 rounded-2xl p-3 sm:p-4 flex flex-col items-center relative cursor-pointer ${rarityClass} transition-all`}
              >
                {/* Active Equipped Check */}
                {isEquipped && (
                  <div className="absolute top-2 left-2 bg-[#7afac0] text-[#002113] rounded-full p-1 shadow-md border border-[#2A0A5E] z-20">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}

                {/* Stars Top Right */}
                <div className="absolute top-2 right-2 flex gap-0.5 z-20">
                  {Array.from({ length: pet.stars }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-3.5 h-3.5 text-[#FFD700] fill-[#FFD700] drop-shadow-sm"
                    />
                  ))}
                </div>

                {/* 3D Pet Avatar Container */}
                <div className="w-24 h-24 sm:w-28 sm:h-28 mb-2 relative pet-glow rounded-full flex items-center justify-center">
                  <div className="absolute inset-0 bg-[#6d3bd7]/20 rounded-full blur-md pointer-events-none" />
                  <img
                    src={pet.imageUrl}
                    alt={pet.name}
                    className="w-full h-full object-contain absolute z-10 -top-3 scale-110 drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]"
                  />
                </div>

                {/* Pet Name & Level */}
                <h4 className="font-extrabold text-sm sm:text-base text-[#FDF4FF] mt-1 text-center truncate w-full">
                  {pet.name}
                </h4>
                <p className="text-xs font-bold text-[#d0bcff] mb-2.5">
                  Lvl {pet.level} • {pet.rarity}
                </p>

                {/* Ability Box */}
                <div className="bg-[#1c0838]/80 rounded-xl p-2 w-full text-center border border-white/10 shadow-inner">
                  <span className="text-[10px] font-black text-[#cbc3d7]/70 block mb-0.5 tracking-wider uppercase">
                    ABILITY
                  </span>
                  <p className="text-xs font-extrabold text-[#7afac0] truncate">
                    {pet.abilityTitle}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Egg Hatch Celebration Modal */}
      <AnimatePresence>
        {hatchedPet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.7, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.7 }}
              className="glass-panel bg-[#331566] border-2 border-[#7afac0] rounded-3xl p-6 max-w-sm w-full text-center relative shadow-2xl"
            >
              <div className="w-16 h-16 mx-auto rounded-full bg-[#7afac0] flex items-center justify-center shadow-lg mb-2">
                <Sparkles className="w-9 h-9 text-[#003822]" />
              </div>
              <h3 className="text-2xl font-black text-[#7afac0] mb-1">
                New Pet Hatched!
              </h3>
              <p className="text-xs font-bold text-[#d0bcff] uppercase tracking-wider mb-4">
                {hatchedPet.rarity} Companion
              </p>

              <div className="w-36 h-36 mx-auto relative mb-4 pet-glow">
                <img
                  src={hatchedPet.imageUrl}
                  alt={hatchedPet.name}
                  className="w-full h-full object-contain animate-float"
                />
              </div>

              <h4 className="text-xl font-extrabold text-white mb-1">
                {hatchedPet.name}
              </h4>
              <p className="text-xs text-[#cbc3d7] mb-6">
                {hatchedPet.abilityDesc}
              </p>

              <button
                onClick={() => {
                  sounds.playTap();
                  setHatchedPet(null);
                }}
                className="w-full py-3.5 bg-[#7afac0] text-[#003822] font-black rounded-full squishy-btn tracking-wider uppercase cursor-pointer"
              >
                Awesome! Let's Play
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
