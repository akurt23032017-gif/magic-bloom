import React, { useState } from 'react';
import { UserStats } from '../types';
import { sounds } from '../audio';
import { Gem, Coins, Sparkles, Gift, Crown, Check, Zap } from 'lucide-react';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import { isNative, nativeStore, PRODUCTS } from '../game/nativeMonetization';

interface ShopScreenProps {
  stats: UserStats;
  onUpdateStats: (newStats: Partial<UserStats>) => void;
  /** Ödeme akışını aç (ürün ID'siyle) */
  onOpenPremium?: (productId?: string) => void;
  /** Kullanıcı Plus aboneliğinde mi? */
  isPlus?: boolean;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  stats,
  onUpdateStats,
  onOpenPremium,
  isPlus = false,
}) => {
  const [dailyClaimed, setDailyClaimed] = useState<boolean>(false);
  const tr = stats.language === 'tr';

  const handleClaimDaily = () => {
    if (dailyClaimed) return;
    sounds.playVictory();
    confetti({
      particleCount: 70,
      spread: 70,
      origin: { y: 0.6 },
    });
    setDailyClaimed(true);
    onUpdateStats({
      gems: stats.gems + 100,
      coins: stats.coins + 500,
      energy: Math.min(stats.maxEnergy, stats.energy + 5),
    });
  };

  const handleBuyGems = async (productId: string, amount: number, bonusCoins: number) => {
    if (isNative()) {
      // Native mağazada RevenueCat gerçek satın alma yapar; ödül doğrulanınca verilir
      const product = PRODUCTS.find((p) => p.id === productId);
      if (product) {
        const result = await nativeStore.buy(product.id);
        if (!result.ok) {
          if (!result.cancelled) alert(result.error || 'Purchase failed');
          return;
        }
      }
      sounds.playSpeedUp();
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      onUpdateStats({ gems: stats.gems + amount, coins: stats.coins + bonusCoins });
      return;
    }

    // Web: gerçek ödeme sağlayıcısına yönlendir; ödül yalnızca webhook onayıyla verilir
    if (onOpenPremium) {
      sounds.playTap();
      onOpenPremium(productId);
      return;
    }
    alert(tr
      ? 'Ödeme sağlayıcısı yapılandırılmadı; ücretsiz ödül verilmez.'
      : 'Payment provider not configured; no free gems are granted.');
  };

  return (
    <div className="relative w-full min-h-[calc(100dvh-168px)] mt-20 px-4 sm:px-6 pb-28 pt-2 max-w-2xl mx-auto flex flex-col gap-6 select-none">
      {/* Premium Plus Banner */}
      {onOpenPremium && (
        <motion.button
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => {
            sounds.playTap();
            onOpenPremium();
          }}
          className={`relative overflow-hidden rounded-3xl border p-5 text-left shadow-2xl transition-transform hover:scale-[1.02] ${
            isPlus
              ? 'border-[#4ADE80]/50 bg-gradient-to-r from-[#4ADE80]/20 to-transparent'
              : 'border-[#FFD700]/40 bg-gradient-to-r from-[#FFD700]/15 via-[#9B59B6]/15 to-transparent'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${
                  isPlus
                    ? 'bg-[#4ADE80] text-[#002113]'
                    : 'bg-gradient-to-br from-[#FFD700] to-[#FF8C00] text-[#301400]'
                }`}
              >
                {isPlus ? <Check size={28} /> : <Crown size={28} className="text-white" />}
              </div>
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-1.5">
                  Magic Bloom Plus
                  {isPlus && (
                    <span className="rounded bg-[#4ADE80]/25 px-2 py-0.5 text-[10px] font-bold text-[#4ADE80]">
                      AKTİF
                    </span>
                  )}
                </h3>
                <p className="text-xs text-[#cbc3d7]">
                  {isPlus
                    ? 'Sınırsız AI ipucu & reklamsız oynama'
                    : 'Sınırsız AI ipucu • Reklamsız • Özel petler'}
                </p>
              </div>
            </div>
            {!isPlus && (
              <div className="flex-none rounded-full bg-[#FFD700] px-4 py-2 text-xs font-black uppercase text-[#301400]">
                {stats.language === 'tr' ? 'Upgrade' : 'Upgrade'}
              </div>
            )}
          </div>
        </motion.button>
      )}

      {/* Daily Gift Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel bg-gradient-to-r from-[#5517be]/60 to-[#331566]/80 rounded-3xl p-5 border border-white/20 shadow-2xl flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-[#FFD700] flex items-center justify-center shadow-lg text-[#301400]">
            <Gift className="w-8 h-8 animate-bounce" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white flex items-center gap-1.5">
              Daily Forest Blessing <Sparkles className="w-4 h-4 text-[#FFD700]" />
            </h3>
            <p className="text-xs text-[#cbc3d7]">
              +100 Gems 💎 • +500 Coins 🪙 • +5 Energy ⚡
            </p>
          </div>
        </div>

        <button
          disabled={dailyClaimed}
          onClick={handleClaimDaily}
          className={`px-5 py-3 rounded-full text-xs font-black tracking-wider uppercase whitespace-nowrap cursor-pointer ${
            dailyClaimed
              ? 'bg-[#1c0838] text-[#cbc3d7]/50 cursor-not-allowed border border-white/10'
              : 'bg-[#7afac0] text-[#003822] squishy-btn shadow-lg'
          }`}
        >
          {dailyClaimed ? 'Claimed ✓' : 'Claim Free'}
        </button>
      </motion.div>

      {/* Gem Store Grid */}
      <div>
        <h3 className="text-lg sm:text-xl font-extrabold text-white mb-3 flex items-center gap-2">
          <Gem className="w-5 h-5 text-[#ADC6FF]" />
          Gem Bundles
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {[
            { id: 'gems_small', gems: 100, coins: 500, label: 'Pouch of Gems', popular: false },
            { id: 'gems_medium', gems: 350, coins: 1500, label: 'Chest of Gems', popular: true },
            { id: 'gems_large', gems: 900, coins: 4000, label: 'Vault of Wonders', popular: false },
          ].map((pack) => (
            <motion.div
              key={pack.id}
              whileHover={{ scale: 1.03 }}
              className={`glass-panel bg-[#331566]/70 rounded-2xl p-4 flex flex-col items-center text-center border relative ${
                pack.popular ? 'border-[#7afac0] ring-2 ring-[#7afac0]/30' : 'border-white/15'
              }`}
            >
              {pack.popular && (
                <span className="absolute -top-2.5 bg-[#7afac0] text-[#002113] text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Best Value
                </span>
              )}

              <div className="w-16 h-16 rounded-full bg-[#1c0838] flex items-center justify-center my-2 shadow-inner border border-white/10">
                <Gem className="w-8 h-8 text-[#ADC6FF] fill-[#ADC6FF] animate-pulse" />
              </div>

              <h4 className="font-extrabold text-sm text-white mb-0.5">
                {pack.label}
              </h4>
              <div className="text-sm font-black text-[#7afac0] mb-0.5">
                +{pack.gems} Gems
              </div>
              <div className="text-[11px] text-[#FFD700] mb-3">
                +{pack.coins} Coins
              </div>

              <button
                onClick={() => handleBuyGems(pack.id, pack.gems, pack.coins)}
                className="w-full py-2 bg-[#7afac0] text-[#003822] font-black text-xs rounded-full squishy-btn cursor-pointer uppercase"
              >
                {tr ? 'SATIN AL' : 'BUY'}
              </button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Bloom Pass VIP Card */}
      <div className="glass-panel bg-gradient-to-br from-[#944b00]/70 to-[#331566]/80 rounded-3xl p-5 border border-[#ffdcc5]/30 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#FFD700] to-[#ffdcc5] flex items-center justify-center shadow-lg text-[#301400]">
            <Crown className="w-8 h-8" />
          </div>
          <div>
            <h4 className="text-base font-black text-white flex items-center gap-1.5">
              {tr ? 'Royal Bloom Günlük Destek' : 'Royal Bloom Daily Boost'} <Sparkles className="w-4 h-4 text-[#FFD700]" />
            </h4>
            <p className="text-xs text-[#cbc3d7]">
              {tr
                ? 'Ücretsiz günlük enerji dolumu. Gerçek ödeme, abonelik veya sınırsız can vaadi yoktur.'
                : 'Free daily energy refill. No real payment, subscription or unlimited-lives promise.'}
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            sounds.playVictory();
            alert(tr
              ? 'Günlük enerji dolduruldu. Bu ücretsiz bir oyun içi ödüldür; ödeme veya abonelik yok.'
              : 'Daily energy refilled. This is a free in-game reward; no payment or subscription.');
            onUpdateStats({ energy: stats.maxEnergy });
          }}
          className="w-full sm:w-auto px-6 py-3 bg-[#FFD700] text-[#301400] text-xs font-black rounded-full squishy-btn-gold cursor-pointer whitespace-nowrap uppercase"
        >
          {tr ? 'ENERJİYİ DOLDUR' : 'REFILL ENERGY'} 👑
        </button>
      </div>
    </div>
  );
};
