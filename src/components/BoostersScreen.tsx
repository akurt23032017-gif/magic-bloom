import React from 'react';
import { UserStats } from '../types';
import { sounds } from '../audio';
import { Wrench, Wand2, RefreshCw, Sparkles, Plus, FlaskConical, Gift, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';

interface BoostersScreenProps {
  stats: UserStats;
  onUpdateStats: (newStats: Partial<UserStats>) => void;
  onOpenShop: () => void;
}

export const BoostersScreen: React.FC<BoostersScreenProps> = ({
  stats,
  onUpdateStats,
  onOpenShop,
}) => {
  const boosterList = [
    {
      id: 'hammer',
      name: 'Magic Hammer',
      desc: 'Smashes any single tile or wooden crate obstacle on the game board instantly.',
      count: stats.boosters.hammer,
      icon: <Wrench className="w-7 h-7 text-[#d0bcff]" />,
      color: 'bg-[#5517be]',
      costGems: 40,
    },
    {
      id: 'wand',
      name: 'Prism Magic Wand',
      desc: 'Magically eliminates all tiles of a chosen color from the whole board at once.',
      count: stats.boosters.wand,
      icon: <Wand2 className="w-8 h-8 text-[#ffdcc5]" />,
      color: 'bg-[#944b00]',
      costGems: 60,
    },
    {
      id: 'shuffle',
      name: 'Starlight Reshuffle',
      desc: 'Shuffles the entire puzzle board with cosmic stardust when moves are tricky.',
      count: stats.boosters.shuffle,
      icon: <RefreshCw className="w-7 h-7 text-[#7afac0]" />,
      color: 'bg-[#006c49]',
      costGems: 30,
    },
  ];

  const handleBuyBooster = (id: 'hammer' | 'wand' | 'shuffle', cost: number) => {
    if (stats.gems < cost) {
      sounds.playTap();
      alert('Not enough gems! Visit the shop to get more gems.');
      return;
    }
    sounds.playSpeedUp();
    onUpdateStats({
      gems: stats.gems - cost,
      boosters: {
        ...stats.boosters,
        [id]: stats.boosters[id] + 1,
      },
    });
  };

  return (
    <div className="relative w-full min-h-[calc(100dvh-168px)] mt-20 px-4 sm:px-6 pb-28 pt-2 max-w-2xl mx-auto flex flex-col gap-6 select-none">
      {/* Header Overview */}
      <div className="glass-panel bg-[#331566]/60 rounded-3xl p-5 border border-white/20 shadow-2xl flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            Booster Sanctuary <Sparkles className="w-5 h-5 text-[#FFD700]" />
          </h2>
          <p className="text-xs sm:text-sm text-[#cbc3d7]">
            Empower your puzzle matches with enchanted ancient relics
          </p>
        </div>

        <button
          onClick={() => {
            sounds.playTap();
            onOpenShop();
          }}
          className="px-4 py-2 bg-[#7afac0] text-[#003822] text-xs font-black rounded-full squishy-btn cursor-pointer whitespace-nowrap"
        >
          Get Gems 💎
        </button>
      </div>

      {/* Boosters List */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {boosterList.map((item) => (
          <motion.div
            key={item.id}
            whileHover={{ scale: 1.02, y: -2 }}
            className="glass-panel bg-[#331566]/60 rounded-3xl p-5 flex flex-col items-center text-center border border-white/15 shadow-xl relative"
          >
            {/* Quantity Badge */}
            <div className="absolute top-3 right-3 bg-[#1c0838] border border-white/20 px-3 py-1 rounded-full text-xs font-black text-[#7afac0]">
              x{item.count} Owned
            </div>

            {/* Booster Icon Orb */}
            <div className={`w-18 h-18 rounded-full ${item.color} flex items-center justify-center shadow-lg mb-3 mt-2 border-2 border-white/20 pet-glow`}>
              {item.icon}
            </div>

            <h3 className="font-extrabold text-base text-white mb-1">
              {item.name}
            </h3>
            <p className="text-xs text-[#cbc3d7] mb-4 flex-1">
              {item.desc}
            </p>

            <button
              onClick={() => handleBuyBooster(item.id as 'hammer' | 'wand' | 'shuffle', item.costGems)}
              className="w-full py-2.5 bg-[#5517be] hover:bg-[#6d3bd7] text-white text-xs font-black rounded-full squishy-btn-purple tracking-wider cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Craft (+1 for {item.costGems} 💎)
            </button>
          </motion.div>
        ))}
      </div>

      {/* Alchemist Cauldron Mini Feature */}
      <div className="glass-panel bg-[#1c0838]/80 rounded-3xl p-5 border border-white/15 flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#944b00] to-[#ffdcc5] flex items-center justify-center shadow-inner">
          <FlaskConical className="w-7 h-7 text-[#301400]" />
        </div>
        <div className="flex-1">
          <h4 className="font-extrabold text-sm text-white mb-0.5">
            Alchemist Cauldron
          </h4>
          <p className="text-xs text-[#cbc3d7]">
            Combine blooms to brew bonus energy charges and booster chests!
          </p>
        </div>
        <button
          onClick={() => {
            sounds.playTap();
            alert('Cauldron is simmering with fragrant petals! Check back soon for new potion formulas.');
          }}
          className="px-3.5 py-2 bg-[#7afac0] text-[#003822] text-xs font-black rounded-full squishy-btn cursor-pointer whitespace-nowrap"
        >
          Brew Potion
        </button>
      </div>
    </div>
  );
};
