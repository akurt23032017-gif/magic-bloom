/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ScreenType, LevelConfig, Pet, UserStats, PreLevelBoosters } from './types';
import { INITIAL_USER_STATS, INITIAL_PETS, INITIAL_LEVELS } from './data/mockData';
import { TopAppBar } from './components/TopAppBar';
import { BottomNavBar } from './components/BottomNavBar';
import { HomeScreen } from './components/HomeScreen';
import { WorldMapScreen } from './components/WorldMapScreen';
import { PetsScreen } from './components/PetsScreen';
import { Match3Game } from './components/Match3Game';
import { BoostersScreen } from './components/BoostersScreen';
import { ShopScreen } from './components/ShopScreen';
import { SettingsModal } from './components/SettingsModal';
import { EventModal } from './components/EventModal';
import { LevelBriefingModal } from './components/LevelBriefingModal';
import { PetDetailModal } from './components/PetDetailModal';
import { LuckySpinModal } from './components/LuckySpinModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { DailyRewardModal } from './components/DailyRewardModal';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { AICoachModal, type AICoachMode } from './components/AICoachModal';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { PremiumModal } from './components/PremiumModal';
import type { SessionUser } from './components/UserMenu';
import { ErrorBoundary } from './components/ErrorBoundary';
import { nativeStore } from './game/nativeMonetization';
import { sounds } from './audio';
import { getTodayReward } from './data/dailyRewards';
import { addLeaderboardEntry } from './data/leaderboard';
import { syncPlayer, submitScore, getPlayerId, setPlayerName } from './api/client';
import { getSessionUser } from './api/auth';
import {
  fetchSubscriptionStatus,
  readCheckoutResult,
  verifyPurchase,
  type SubscriptionStatus,
} from './api/payments';

export default function App() {
  // State management with local storage persistence
  const [stats, setStats] = useState<UserStats>(() => {
    const saved = localStorage.getItem('magic_bloom_stats');
    if (saved) {
      try {
        return { ...INITIAL_USER_STATS, ...JSON.parse(saved) };
      } catch {
        return INITIAL_USER_STATS;
      }
    }
    return INITIAL_USER_STATS;
  });

  const [pets, setPets] = useState<Pet[]>(() => {
    const saved = localStorage.getItem('magic_bloom_pets');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_PETS;
      }
    }
    return INITIAL_PETS;
  });

  const [levels, setLevels] = useState<LevelConfig[]>(() => {
    const saved = localStorage.getItem('magic_bloom_levels');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_LEVELS;
      }
    }
    return INITIAL_LEVELS;
  });

  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [activeLevel, setActiveLevel] = useState<LevelConfig | null>(null);
  const [activePreBoosters, setActivePreBoosters] = useState<PreLevelBoosters | undefined>(undefined);
  const [inspectingPet, setInspectingPet] = useState<Pet | null>(null);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showEventModal, setShowEventModal] = useState<boolean>(false);
  const [showLuckySpin, setShowLuckySpin] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [selectedBriefingLevel, setSelectedBriefingLevel] = useState<LevelConfig | null>(null);
  const [showDailyReward, setShowDailyReward] = useState<boolean>(false);
  const [aiCoachMode, setAiCoachMode] = useState<AICoachMode | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [showAuth, setShowAuth] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [showPremium, setShowPremium] = useState<boolean>(false);
  const [premiumInitialProduct, setPremiumInitialProduct] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);

  // Restore session on mount
  useEffect(() => {
    getSessionUser()
      .then((u) => {
        setUser(u);
        if (u) setPlayerName(u.name);
      })
      .catch(() => {})
      .finally(() => setAuthChecked(true));
  }, []);

  // Abonelik durumunu yükle
  // Native store / AdMob SDK init (no-op on web).
  useEffect(() => {
    void nativeStore.init().catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setSubscription(null);
      return;
    }
    fetchSubscriptionStatus()
      .then(setSubscription)
      .catch(() => {});
  }, [user]);

  // Ödeme dönüşü: yalnızca sağlayıcı doğrulamasıyla ödülleri ver
  // (dönüş URL'si veya "success" parametresi kanıt değildir)
  useEffect(() => {
    const result = readCheckoutResult();
    const providerRef = result.sessionId || result.checkoutRef;
    if (result.status !== 'success' || !providerRef) return;

    // Ürün/sağlayıcı bilgisini session storage'dan al (checkout başlangıcında saklanır)
    const productId = sessionStorage.getItem('magic_bloom_purchase_product');
    const provider = result.provider || sessionStorage.getItem('magic_bloom_purchase_provider') || undefined;
    sessionStorage.removeItem('magic_bloom_purchase_product');
    sessionStorage.removeItem('magic_bloom_purchase_provider');
    sessionStorage.removeItem('magic_bloom_checkout_ref');
    if (!productId) return;

    verifyPurchase(providerRef, productId, provider).then((res) => {
      if (res?.ok) {
        handleUpdateStats({
          gems: stats.gems + (res.gems ?? 0),
          coins: stats.coins + (res.coins ?? 0),
        });
        sounds.playVictory();
        fetchSubscriptionStatus().then(setSubscription).catch(() => {});
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Check daily reward on mount
  useEffect(() => {
    if (getTodayReward()) {
      setShowDailyReward(true);
    }
  }, []);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('magic_bloom_stats', JSON.stringify(stats));
    document.documentElement.lang = stats.language;
    document.documentElement.dir = ['ar', 'ur', 'fa', 'ps'].includes(stats.language) ? 'rtl' : 'ltr';
  }, [stats]);

  useEffect(() => {
    localStorage.setItem('magic_bloom_pets', JSON.stringify(pets));
  }, [pets]);

  useEffect(() => {
    localStorage.setItem('magic_bloom_levels', JSON.stringify(levels));
  }, [levels]);

  // Sync player profile to Neon Postgres (only when signed in)
  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      syncPlayer({
        level: stats.currentLevel,
        stars: stats.stars,
        gems: stats.gems,
        coins: stats.coins,
        totalScore: levels.reduce((sum, l) => sum + l.highScore, 0),
        gamesPlayed: levels.filter((l) => l.completed).length,
        language: stats.language,
        activePetId: stats.activePetId,
      }).catch(() => {});
    }, 1500); // debounce: her değişimde değil, kısa aralıklarla gönder
    return () => clearTimeout(timer);
  }, [user, stats.currentLevel, stats.stars, stats.gems, stats.coins, stats.language, stats.activePetId, levels]);

  // Passive Energy Regeneration (every 5 minutes = 1 energy)
  useEffect(() => {
    const checkEnergyRegen = () => {
      if (stats.energy >= stats.maxEnergy) return;

      const now = Date.now();
      const elapsedSeconds = Math.floor((now - stats.lastEnergyTimestamp) / 1000);
      const regenRateSeconds = 300; // 5 minutes

      if (elapsedSeconds >= regenRateSeconds) {
        const gainedEnergy = Math.floor(elapsedSeconds / regenRateSeconds);
        const newEnergy = Math.min(stats.maxEnergy, stats.energy + gainedEnergy);
        const newTimestamp = now - ((elapsedSeconds % regenRateSeconds) * 1000);

        setStats((prev) => ({
          ...prev,
          energy: newEnergy,
          lastEnergyTimestamp: newTimestamp,
        }));
      }
    };

    checkEnergyRegen();
    const interval = setInterval(checkEnergyRegen, 10000);
    return () => clearInterval(interval);
  }, [stats.energy, stats.maxEnergy, stats.lastEnergyTimestamp]);

  const handleUpdateStats = (newStats: Partial<UserStats>) => {
    setStats((prev) => ({ ...prev, ...newStats }));
  };

  const handleSelectLevel = (lvl: LevelConfig) => {
    setSelectedBriefingLevel(lvl);
  };

  const handleStartLevelFromBriefing = (preBoosters: PreLevelBoosters) => {
    if (selectedBriefingLevel) {
      if (stats.energy <= 0) {
        setCurrentScreen('shop');
        setSelectedBriefingLevel(null);
        return;
      }

      // Deduct 1 energy
      handleUpdateStats({
        energy: Math.max(0, stats.energy - 1),
        lastEnergyTimestamp: stats.energy >= stats.maxEnergy ? Date.now() : stats.lastEnergyTimestamp,
      });

      setActivePreBoosters(preBoosters);
      setActiveLevel(selectedBriefingLevel);
      setSelectedBriefingLevel(null);
      setCurrentScreen('gameplay');
    }
  };

  const handlePlayNow = () => {
    const current = levels.find((l) => l.id === stats.currentLevel) || levels[0];
    handleSelectLevel(current);
  };

  const handleCompleteLevel = (
    stars: number,
    score: number,
    rewards: { gems: number; coins: number; stars: number }
  ) => {
    if (!activeLevel) return;

    // Update level completed state
    setLevels((prev) =>
      prev.map((lvl) => {
        if (lvl.id === activeLevel.id) {
          return {
            ...lvl,
            completed: true,
            starsEarned: Math.max(lvl.starsEarned, stars),
            highScore: Math.max(lvl.highScore, score),
          };
        }
        if (lvl.id === activeLevel.id + 1) {
          return { ...lvl, unlocked: true };
        }
        return lvl;
      })
    );

    // Update player stats
    setStats((prev) => ({
      ...prev,
      currentLevel: Math.max(prev.currentLevel, activeLevel.id + 1),
      stars: prev.stars + stars,
      gems: prev.gems + rewards.gems,
      coins: prev.coins + rewards.coins,
      eggProgress: Math.min(100, prev.eggProgress + 15),
    }));

    // Add to leaderboard (local + global Neon Postgres)
    addLeaderboardEntry({
      playerName: localStorage.getItem('magic_bloom_player_name') || 'Oyuncu',
      score,
      level: activeLevel.id,
      stars,
    });
    submitScore(score, activeLevel.id, stars).catch(() => {});
    syncPlayer({
      level: activeLevel.id + 1,
      stars: stats.stars + stars,
      gems: stats.gems + rewards.gems,
      coins: stats.coins + rewards.coins,
      totalScore: levels.reduce((sum, l) => sum + l.highScore, 0),
      gamesPlayed: levels.filter((l) => l.completed).length + 1,
      language: stats.language,
      activePetId: stats.activePetId,
    }).catch(() => {});

    // Return to World Map
    setCurrentScreen('map');
    setActiveLevel(null);
  };

  const handleLevelUpPet = (petId: string) => {
    setPets((prev) =>
      prev.map((p) => {
        if (p.id === petId) {
          const cost = p.level * 150;
          setStats((st) => ({ ...st, coins: Math.max(0, st.coins - cost) }));
          return {
            ...p,
            level: Math.min(p.maxLevel, p.level + 1),
            stars: Math.min(5, p.stars + (p.level % 5 === 0 ? 1 : 0)),
          };
        }
        return p;
      })
    );
  };

  const handleUnlockPet = (petId: string) => {
    setPets((prev) =>
      prev.map((p) => (p.id === petId ? { ...p, unlocked: true } : p))
    );
  };

  const handleResetGame = () => {
    localStorage.removeItem('magic_bloom_stats');
    localStorage.removeItem('magic_bloom_pets');
    localStorage.removeItem('magic_bloom_levels');
    setStats(INITIAL_USER_STATS);
    setPets(INITIAL_PETS);
    setLevels(INITIAL_LEVELS);
    setCurrentScreen('home');
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen w-full bg-[#2A0A5E] text-[#FDF4FF] font-['Quicksand',sans-serif] relative overflow-hidden flex flex-col">
      {/* Top App Bar Header (except when in active gameplay) */}
      {currentScreen !== 'gameplay' && (
        <TopAppBar
          stats={stats}
          onOpenSettings={() => setShowSettings(true)}
          onOpenShop={() => setCurrentScreen('shop')}
          onOpenSpin={() => setShowLuckySpin(true)}
          onOpenGuide={() => setShowGuideModal(true)}
          onOpenLeaderboard={() => setCurrentScreen('leaderboard')}
          user={user}
          onRequireAuth={() => {
            setAuthMode('signin');
            setShowAuth(true);
          }}
          onUserChange={(u) => {
            setUser(u);
            if (u) setPlayerName(u.name);
          }}
          title={
            currentScreen === 'home'
              ? 'Magic Bloom'
              : currentScreen === 'map'
              ? 'World Map'
              : currentScreen === 'pets'
              ? 'Magic Bloom'
              : currentScreen === 'boosters'
              ? 'Sanctuary'
              : currentScreen === 'leaderboard'
              ? 'Liderlik Tablosu'
              : 'Enchanted Shop'
          }
        />
      )}

      {/* Main Screens Container */}
      <main className="flex-1 w-full flex flex-col relative z-10">
        {currentScreen === 'home' && (
          <HomeScreen
            stats={stats}
            levels={levels}
            onPlayNow={handlePlayNow}
            onOpenEvent={() => setShowEventModal(true)}
            onOpenShop={() => setCurrentScreen('shop')}
            onOpenAICoach={(mode) => setAiCoachMode(mode)}
          />
        )}

        {currentScreen === 'map' && (
          <WorldMapScreen
            stats={stats}
            levels={levels}
            onSelectLevel={handleSelectLevel}
          />
        )}

        {currentScreen === 'pets' && (
          <PetsScreen
            stats={stats}
            pets={pets}
            onUpdateStats={handleUpdateStats}
            onSelectPet={(pet) => setInspectingPet(pet)}
            onUnlockPet={handleUnlockPet}
          />
        )}

        {currentScreen === 'boosters' && (
          <BoostersScreen
            stats={stats}
            onUpdateStats={handleUpdateStats}
            onOpenShop={() => setCurrentScreen('shop')}
          />
        )}

        {currentScreen === 'shop' && (
          <ShopScreen
            stats={stats}
            onUpdateStats={handleUpdateStats}
            onOpenPremium={(productId) => {
              if (!user) {
                setAuthMode('signin');
                setShowAuth(true);
                return;
              }
              setPremiumInitialProduct(productId ?? null);
              setShowPremium(true);
            }}
            isPlus={subscription?.tier === 'plus'}
          />
        )}

        {currentScreen === 'leaderboard' && (
          <LeaderboardScreen
            currentScore={levels.reduce((sum, l) => sum + l.highScore, 0)}
            currentLevel={stats.currentLevel}
            currentStars={stats.stars}
            language={stats.language}
            isAuthenticated={!!user}
            onRequireAuth={() => {
              setAuthMode('signin');
              setShowAuth(true);
            }}
          />
        )}

        {currentScreen === 'gameplay' && activeLevel && (
          <Match3Game
            level={activeLevel}
            stats={stats}
            pets={pets}
            preBoosters={activePreBoosters}
            onCompleteLevel={handleCompleteLevel}
            onExit={() => {
              setCurrentScreen('map');
              setActiveLevel(null);
            }}
            onUpdateStats={handleUpdateStats}
          />
        )}
      </main>

      {/* Bottom Navigation Bar (hidden in active gameplay) */}
      {currentScreen !== 'gameplay' && (
        <BottomNavBar
          currentScreen={currentScreen}
          onNavigate={(screen) => setCurrentScreen(screen)}
          eggReady={stats.eggProgress >= 100}
          language={stats.language}
        />
      )}

      {/* Modals */}
      {/* Level Briefing Modal */}
      {selectedBriefingLevel && (
        <LevelBriefingModal
          level={selectedBriefingLevel}
          stats={stats}
          pets={pets}
          onStartLevel={handleStartLevelFromBriefing}
          onClose={() => setSelectedBriefingLevel(null)}
          onSelectPet={(petId) => handleUpdateStats({ activePetId: petId })}
        />
      )}

      {/* Pet Detail Modal */}
      {inspectingPet && (
        <PetDetailModal
          pet={pets.find((p) => p.id === inspectingPet.id) || inspectingPet}
          stats={stats}
          onClose={() => setInspectingPet(null)}
          onEquip={(petId) => handleUpdateStats({ activePetId: petId })}
          onLevelUp={handleLevelUpPet}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          stats={stats}
          onClose={() => setShowSettings(false)}
          onUpdateStats={handleUpdateStats}
          onResetGame={handleResetGame}
          onOpenGuide={() => {
            setShowSettings(false);
            setShowGuideModal(true);
          }}
        />
      )}

      {/* Bloom Rush Event Modal */}
      {showEventModal && (
        <EventModal
          stats={stats}
          onClose={() => setShowEventModal(false)}
          onPlayEvent={handlePlayNow}
        />
      )}

      {/* Lucky Spin Wheel Modal */}
      {showLuckySpin && (
        <LuckySpinModal
          stats={stats}
          onClose={() => setShowLuckySpin(false)}
          onUpdateStats={handleUpdateStats}
        />
      )}

      {/* How to Play Spellbook Modal */}
      {showGuideModal && (
        <HowToPlayModal
          stats={stats}
          onClose={() => setShowGuideModal(false)}
        />
      )}

      {/* Premium Shop Modal */}
      {showPremium && (
        <PremiumModal
          open={showPremium}
          language={stats.language}
          onClose={() => { setShowPremium(false); setPremiumInitialProduct(null); }}
          initialProductId={premiumInitialProduct}
          onReward={(gems, coins) => {
            handleUpdateStats({
              gems: stats.gems + gems,
              coins: stats.coins + coins,
            });
            sounds.playVictory();
            fetchSubscriptionStatus().then(setSubscription).catch(() => {});
          }}
        />
      )}

      {/* Auth Modal */}
      {showAuth && (
        <AuthModal
          open={showAuth}
          initialMode={authMode}
          language={stats.language}
          onClose={() => setShowAuth(false)}
          onSuccess={(u) => {
            setUser(u);
            setPlayerName(u.name);
          }}
        />
      )}

      {/* AI Coach Modal */}
      {aiCoachMode && (
        <AICoachModal
          open={true}
          mode={aiCoachMode}
          language={stats.language}
          payload={{
            // hint
            levelId: activeLevel?.id ?? stats.currentLevel,
            targetFlowers: activeLevel?.targetFlowers ?? levels.find((l) => l.id === stats.currentLevel)?.targetFlowers ?? 0,
            targetCrates: activeLevel?.targetCrates ?? levels.find((l) => l.id === stats.currentLevel)?.targetCrates ?? 0,
            moves: activeLevel?.moves ?? levels.find((l) => l.id === stats.currentLevel)?.moves ?? 0,
            petName: pets.find((p) => p.id === stats.activePetId)?.name ?? 'Bunny',
            petRarity: pets.find((p) => p.id === stats.activePetId)?.rarity ?? 'Common',
            // coach
            level: stats.currentLevel,
            stars: stats.stars,
            coins: stats.coins,
            gems: stats.gems,
            energy: stats.energy,
          }}
          onClose={() => setAiCoachMode(null)}
          isPlus={subscription?.tier === 'plus' || nativeStore.plus}
          isAuthenticated={!!user}
          onRequireAuth={() => {
            setAuthMode('signin');
            setShowAuth(true);
          }}
        />
      )}

      {/* Daily Reward Modal */}
      {showDailyReward && (
        <DailyRewardModal
          stats={stats}
          onClose={() => setShowDailyReward(false)}
          onClaim={(reward) => {
            handleUpdateStats({
              coins: stats.coins + reward.coins,
              gems: stats.gems + reward.gems,
              energy: Math.min(stats.maxEnergy, stats.energy + reward.energy),
              boosters: reward.boosters ? {
                hammer: stats.boosters.hammer + (reward.boosters.hammer || 0),
                wand: stats.boosters.wand + (reward.boosters.wand || 0),
                shuffle: stats.boosters.shuffle + (reward.boosters.shuffle || 0),
              } : stats.boosters,
            });
            sounds.playBooster();
          }}
        />
      )}
    </div>
    </ErrorBoundary>
  );
}

