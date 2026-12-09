import React from 'react';
import { UserStats } from '../types';
import { getT } from '../i18n';
import { sounds } from '../audio';
import { BookOpen, Sparkles, X, Rocket, Bomb, Wand2, Wrench, RefreshCw, Zap } from 'lucide-react';
import { motion } from 'motion/react';

interface HowToPlayModalProps {
  stats: UserStats;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ stats, onClose }) => {
  const t = getT(stats.language);

  const sections = [
    {
      title: stats.language === 'tr' ? '1. Temel Eşleştirmeler' : '1. Basic Matches',
      items: [
        { icon: '🌸🌸🌸', title: stats.language === 'tr' ? '3’lü Eşleştirme' : '3-in-a-Row Match', desc: stats.language === 'tr' ? 'Çiçekleri toplar ve puan kazandırır.' : 'Harvests flowers & scores points.' },
        { icon: '🚀', title: stats.language === 'tr' ? '4’lü Eşleştirme (Bloom Roketi)' : '4-in-a-Row (Bloom Rocket)', desc: stats.language === 'tr' ? 'Tüm satırı veya sütunu baştan başa temizler.' : 'Blasts an entire row or column.' },
        { icon: '💣', title: stats.language === 'tr' ? 'T/L Şekli (Bloom Bombası)' : 'T / L-Shape (Bloom Bomb)', desc: stats.language === 'tr' ? '3x3 alandaki tüm taşları ve engelleri patlatır.' : 'Detonates a 3x3 radius explosion.' },
        { icon: '✨', title: stats.language === 'tr' ? '5’li Sıra (Prizma Gökkuşağı)' : '5-in-a-Row (Prism Rainbow)', desc: stats.language === 'tr' ? 'Seçtiğin renkteki tüm taşları tahtadan siler.' : 'Clears all tiles of the swapped color.' },
      ],
    },
    {
      title: stats.language === 'tr' ? '2. Efsanevi Kombo Birleşimleri' : '2. Legendary Powerup Combos',
      items: [
        { icon: '🚀 + 🚀', title: stats.language === 'tr' ? 'Çift Roket' : 'Double Rocket', desc: stats.language === 'tr' ? 'Hem yatay hem dikey tam artı şeklinde temizler.' : 'Cross blast: Clears full row + full column.' },
        { icon: '🚀 + 💣', title: stats.language === 'tr' ? 'Roket + Bomba' : 'Rocket + Bomb', desc: stats.language === 'tr' ? '3 satır ve 3 sütun boyunca devasa patlama yapar.' : 'Mega blast: Clears 3 full rows & 3 columns!' },
        { icon: '💣 + 💣', title: stats.language === 'tr' ? 'Çift Bomba' : 'Double Bomb', desc: stats.language === 'tr' ? '5x5 süpernova patlaması oluşturur.' : 'Supernova: Clears a massive 5x5 area!' },
        { icon: '✨ + 🚀/💣', title: stats.language === 'tr' ? 'Gökkuşağı Dönüşümü' : 'Rainbow Fusion', desc: stats.language === 'tr' ? 'O renkteki tüm taşları roket veya bombaya dönüştürür!' : 'Turns all tiles of that color into Rockets/Bombs!' },
      ],
    },
    {
      title: stats.language === 'tr' ? '3. Hayvan Yoldaşlar & Kuluçka' : '3. Companion Buddies & Hatching',
      items: [
        { icon: '🥚', title: stats.language === 'tr' ? 'Mistik Yumurta' : 'Mystic Egg', desc: stats.language === 'tr' ? 'Bölüm kazandıkça kuluçka dolar ve yeni hayvanlar çıkar!' : 'Clearing levels incubates eggs to hatch new pets!' },
        { icon: '🐾', title: stats.language === 'tr' ? 'Yoldaş Güçleri' : 'Pet Ultimate', desc: stats.language === 'tr' ? 'Taş eşleştirdikçe şarj olur, tahtaya sihirli güçler saçar.' : 'Charges with matches, unleashing companion powers.' },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.8, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="glass-panel bg-[#331566] border-2 border-[#d0bcff]/40 rounded-3xl p-5 sm:p-6 max-w-md w-full relative shadow-2xl max-h-[85vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#5517be] flex items-center justify-center shadow-lg text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">{t.howToPlayTitle}</h3>
              <p className="text-xs text-[#cbc3d7]">Magic Bloom Gameplay Codex</p>
            </div>
          </div>
          <button
            onClick={() => {
              sounds.playTap();
              onClose();
            }}
            className="w-9 h-9 rounded-full glass-panel flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="overflow-y-auto pr-1 mt-4 flex flex-col gap-4 no-scrollbar">
          {sections.map((sec, idx) => (
            <div key={idx} className="bg-[#1c0838]/80 rounded-2xl p-3.5 border border-white/10">
              <h4 className="text-xs font-black text-[#7afac0] uppercase tracking-wider mb-2.5">
                {sec.title}
              </h4>
              <div className="flex flex-col gap-2">
                {sec.items.map((item, i) => (
                  <div key={i} className="flex items-start gap-2.5 bg-white/5 p-2 rounded-xl text-xs">
                    <span className="text-base min-w-[28px] text-center">{item.icon}</span>
                    <div className="flex flex-col">
                      <span className="font-extrabold text-white">{item.title}</span>
                      <span className="text-[#cbc3d7] text-[11px] leading-relaxed">{item.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Done Button */}
        <button
          onClick={() => {
            sounds.playTap();
            onClose();
          }}
          className="w-full mt-4 py-3 bg-[#7afac0] text-[#003822] font-black rounded-full squishy-btn tracking-wider uppercase text-xs cursor-pointer shadow-lg"
        >
          {t.close}
        </button>
      </motion.div>
    </div>
  );
};
