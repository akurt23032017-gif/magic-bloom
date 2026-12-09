export type ScreenType = 'home' | 'map' | 'pets' | 'boosters' | 'shop' | 'gameplay' | 'leaderboard';

export type TileType = 
  | 'pink_flower'
  | 'blue_crystal'
  | 'green_seed'
  | 'purple_magic'
  | 'special_rocket'
  | 'special_bomb'
  | 'special_rainbow';

export type ObstacleType = 'crate' | 'ice' | null;

export interface BoardTile {
  id: string;
  row: number;
  col: number;
  type: TileType;
  obstacle: ObstacleType;
  obstacleHealth: number; // For crates (2 hits) or ice (1 hit)
  isMatched?: boolean;
  isNew?: boolean;
}

export type PetRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';

export interface Pet {
  id: string;
  name: string;
  rarity: PetRarity;
  level: number;
  maxLevel: number;
  stars: number;
  abilityTitle: string;
  abilityDesc: string;
  imageUrl: string;
  unlocked: boolean;
  treatsRequired: number;
  powerChargeTurns: number;
  lore: string;
}

export interface LevelConfig {
  id: number;
  title: string;
  targetFlowers: number;
  targetCrates: number;
  moves: number;
  rewards: {
    stars: number;
    gems: number;
    coins: number;
  };
  starsEarned: number;
  unlocked: boolean;
  completed: boolean;
  highScore: number;
}

export interface PreLevelBoosters {
  extraMoves: boolean;
  startRocket: boolean;
  startBomb: boolean;
}

export type LanguageCode = 'tr' | 'en' | 'ar' | 'ur' | 'id' | 'zh' | 'hi' | 'es' | 'bn' | 'ru' | 'fa' | 'de' | 'fr' | 'ms' | 'ps' | 'sq' | 'bs';

export interface UserStats {
  stars: number;
  gems: number;
  coins: number;
  energy: number;
  maxEnergy: number;
  lastEnergyTimestamp: number;
  currentLevel: number;
  activePetId: string;
  boosters: {
    hammer: number;
    wand: number;
    shuffle: number;
  };
  eggProgress: number; // 0 to 100
  eggHatching: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationsEnabled: boolean;
  language: LanguageCode;
  lastSpinTimestamp: number;
}

export interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
}

export interface ParticleEffect {
  id: string;
  x: number;
  y: number;
  color: string;
}
