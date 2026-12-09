import React from 'react';
import { Pet, UserStats } from '../types';
import { sounds } from '../audio';
import { Star, X, Zap, Shield, Sparkles, Check, Heart } from 'lucide-react';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';

interface PetDetailModalProps {
  pet: Pet;
  stats: UserStats;
  onClose: () => void;
  onEquip: (petId: string) => void;
  onLevelUp: (petId: string) => void;
}

export const PetDetailModal: React.FC<PetDetailModalProps> = ({
  pet,
  stats,
  onClose,
  onEquip,
  onLevelUp,
}) => {
  const isEquipped = stats.activePetId === pet.id;
  const upgradeCost = pet.level * 150;

  const handleFeed = () => {
    if (stats.coins < upgradeCost) {
      alert(`Need ${upgradeCost} coins to feed & level up ${pet.name}!`);
      return;
    }
    sounds.playVictory();
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.7 },
    });
    onLevelUp(pet.id);
  };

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

        {/* Pet Avatar Display */}
        <div className="flex flex-col items-center text-center mt-2 mb-4">
          <div className="w-32 h-32 relative pet-glow rounded-full mb-3 flex items-center justify-center">
            <img
              src={pet.imageUrl}
              alt={pet.name}
              className="w-full h-full object-contain animate-float drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]"
            />
          </div>

          <div className="flex gap-1 mb-1">
            {Array.from({ length: pet.stars }).map((_, i) => (
              <Star key={i} className="w-4 h-4 text-[#FFD700] fill-[#FFD700]" />
            ))}
          </div>

          <h3 className="text-2xl font-black text-white">{pet.name}</h3>
          <span className="text-xs font-bold text-[#7afac0] uppercase tracking-wider">
            Lvl {pet.level} • {pet.rarity} Companion
          </span>
        </div>

        {/* Ability details */}
        <div className="bg-[#1c0838]/90 rounded-2xl p-4 mb-4 border border-white/10">
          <div className="text-[10px] font-black text-[#cbc3d7]/70 uppercase tracking-wider mb-1">
            SPECIAL ABILITY
          </div>
          <div className="text-sm font-black text-[#7afac0] mb-1">
            {pet.abilityTitle}
          </div>
          <p className="text-xs text-[#cbc3d7] leading-relaxed">
            {pet.abilityDesc}
          </p>
        </div>

        {/* Lore Snippet */}
        <div className="mb-5 text-[11px] text-[#cbc3d7]/80 italic text-center px-2">
          "{pet.lore}"
        </div>

        {/* Actions: Equip & Level Up */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={handleFeed}
            className="w-full py-3.5 bg-[#7afac0] text-[#003822] font-black rounded-full squishy-btn tracking-wider uppercase text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 fill-[#003822]" />
            Feed & Level Up ({upgradeCost} Coins)
          </button>

          {!isEquipped ? (
            <button
              onClick={() => {
                sounds.playTap();
                onEquip(pet.id);
                onClose();
              }}
              className="w-full py-3 bg-[#5517be] text-white font-bold rounded-full squishy-btn-purple tracking-wider cursor-pointer text-xs flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Set as Active Buddy
            </button>
          ) : (
            <div className="text-center text-xs font-bold text-[#7afac0] py-2">
              ✓ Currently Active Buddy
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
