import React from 'react';
import { ScreenType, LanguageCode } from '../types';
import { sounds } from '../audio';
import { getT } from '../i18n';
import { Home, Map, PawPrint, Layers, ShoppingBag } from 'lucide-react';

interface BottomNavBarProps {
  currentScreen: ScreenType;
  onNavigate: (screen: ScreenType) => void;
  eggReady?: boolean;
  language?: LanguageCode;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  currentScreen,
  onNavigate,
  eggReady = false,
  language = 'en',
}) => {
  const t = getT(language);

  const tabs: { id: ScreenType; label: string; icon: React.ReactNode; badge?: boolean }[] = [
    { id: 'home', label: t.home, icon: <Home className="w-5 h-5 sm:w-6 sm:h-6" /> },
    { id: 'map', label: t.map, icon: <Map className="w-5 h-5 sm:w-6 sm:h-6" /> },
    { id: 'pets', label: t.pets, icon: <PawPrint className="w-5 h-5 sm:w-6 sm:h-6" />, badge: eggReady },
    { id: 'boosters', label: t.boosters, icon: <Layers className="w-5 h-5 sm:w-6 sm:h-6" /> },
    { id: 'shop', label: t.shop, icon: <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" /> },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-20 sm:h-22 z-50 flex justify-around items-center px-2 sm:px-8 pb-safe bg-[#1d0a3d]/95 backdrop-blur-2xl rounded-t-3xl border-t-2 border-white/10 shadow-[0_-8px_30px_rgba(0,0,0,0.4)]">
      {tabs.map((tab) => {
        const isActive = currentScreen === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => {
              sounds.playTap();
              onNavigate(tab.id);
            }}
            className={`relative flex flex-col items-center justify-center transition-all duration-150 cursor-pointer ${
              isActive
                ? 'w-14 h-14 sm:w-18 sm:h-18 bg-[#7afac0] text-[#003822] rounded-2xl shadow-[0_5px_0_0_#005236] scale-105 active:translate-y-1 active:shadow-none'
                : 'w-12 h-12 sm:w-14 sm:h-14 text-[#cbc3d7]/70 hover:text-white hover:scale-105 active:translate-y-1'
            }`}
          >
            <div className="relative">
              {tab.icon}
              {tab.badge && (
                <span className="absolute -top-1.5 -right-2 w-3.5 h-3.5 bg-[#ba1a1a] rounded-full border-2 border-[#1d0a3d] animate-ping" />
              )}
            </div>
            {isActive && (
              <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider mt-0.5 uppercase truncate max-w-[60px] text-center">
                {tab.label}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};

