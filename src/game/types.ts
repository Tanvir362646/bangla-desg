export type GamePhase = 'title' | 'avatar' | 'playing' | 'paused' | 'gameover';

export type BiomeId = 'dhaka' | 'padma' | 'sundarbans' | 'coxsbazar';

export type OutfitId = 'casual' | 'cricket' | 'panjabi' | 'jamdani';

export type PresetAvatarId = 'default-photo' | 'preset-tiger' | 'preset-riverside' | 'preset-sunset';

export type PowerUpType = 'hoverboard' | 'cha' | 'magnet' | 'kite';

export type ObstacleType = 'train' | 'rickshaw' | 'cng' | 'jute' | 'gantry';

export type CollectibleType = 'taka' | 'hilsa' | 'powerup';

export type ExpressionMood = 'ready' | 'happy' | 'boost' | 'shock' | 'glide';

export type AudioMode = 'full' | 'sfx' | 'muted';

export type CaptionTone = 'gold' | 'coral' | 'teal';

export type ComedyCueId =
  | 'start'
  | 'biome_dhaka'
  | 'biome_padma'
  | 'biome_sundarbans'
  | 'biome_coxsbazar'
  | 'jump'
  | 'slide'
  | 'hilsa'
  | 'powerup_hoverboard'
  | 'powerup_cha'
  | 'powerup_magnet'
  | 'powerup_kite';

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  subtitle: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  accentHex: string;
  groundTint: string;
}

export interface OutfitConfig {
  id: OutfitId;
  label: string;
  shirtHex: string;
  sleeveHex: string;
  trimHex: string;
  pantsHex: string;
  shoeHex: string;
  collarStyle: 'collar' | 'jersey' | 'panjabi' | 'jacket';
  costTaka: number;
}

export interface AvatarSettings {
  sourceType: 'photo' | 'preset';
  photoDataUrl: string;
  presetId: PresetAvatarId;
  outfitId: OutfitId;
  skinTone: string;
  hairStyle: 'wavy' | 'short' | 'cap';
  highContrastOutline: boolean;
}

export interface ActivePowerUp {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface GameHudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  distance: number;
  takaRun: number;
  totalTaka: number;
  hilsaRun: number;
  multiplier: number;
  speedKmh: number;
  biome: BiomeId;
  biomeName: string;
  biomeProgress: number;
  biomeBanner: string | null;
  activePowerUps: ActivePowerUp[];
  hoverboardsReady: number;
  expression: ExpressionMood;
  comboToast: string | null;
  captionText: string | null;
  captionTone: CaptionTone;
  isNewBest: boolean;
  muted: boolean;
  audioMode: AudioMode;
  webglError: string | null;
}

export interface PersistedProgress {
  bestScore: number;
  totalTaka: number;
  totalHilsa: number;
  longestRun: number;
  runsPlayed: number;
  hoverboards: number;
  unlockedOutfits: OutfitId[];
  avatar: AvatarSettings;
  muted: boolean;
  audioMode: AudioMode;
}

export const DEFAULT_USER_PHOTO_URL = '/assets/aistudio/cu_profile_photo_500x500_14e9f679.jpg';

export const BIOMES: Record<BiomeId, BiomeConfig> = {
  dhaka: {
    id: 'dhaka',
    name: 'Dhaka',
    subtitle: 'Metro Rail & Old Town',
    skyTop: '#24668d',
    skyBottom: '#f2c58a',
    fogColor: '#e4be8d',
    fogNear: 38,
    fogFar: 138,
    sunColor: '#ffe0a8',
    sunIntensity: 2.35,
    hemiSky: '#90ccf4',
    hemiGround: '#7a523c',
    hemiIntensity: 1.0,
    rimColor: '#ff7d5c',
    accentHex: '#e13b6c',
    groundTint: '#615d58',
  },
  padma: {
    id: 'padma',
    name: 'Padma Bridge',
    subtitle: 'River Crossing at Golden Hour',
    skyTop: '#1f4e78',
    skyBottom: '#f7a96d',
    fogColor: '#eab07e',
    fogNear: 42,
    fogFar: 150,
    sunColor: '#ffd291',
    sunIntensity: 2.6,
    hemiSky: '#7bbce8',
    hemiGround: '#3e6274',
    hemiIntensity: 1.05,
    rimColor: '#ffb347',
    accentHex: '#f59e0b',
    groundTint: '#48505a',
  },
  sundarbans: {
    id: 'sundarbans',
    name: 'Sundarbans',
    subtitle: 'Mangrove Boardwalk',
    skyTop: '#1d4f49',
    skyBottom: '#a6d2b6',
    fogColor: '#8ebfa6',
    fogNear: 32,
    fogFar: 118,
    sunColor: '#e8f5c8',
    sunIntensity: 2.1,
    hemiSky: '#a8e6cf',
    hemiGround: '#2f4531',
    hemiIntensity: 1.0,
    rimColor: '#ffe28a',
    accentHex: '#10b981',
    groundTint: '#5c4b37',
  },
  coxsbazar: {
    id: 'coxsbazar',
    name: "Cox's Bazar",
    subtitle: 'Bay of Bengal Coastline',
    skyTop: '#1e5b9c',
    skyBottom: '#f6d198',
    fogColor: '#ebd0a8',
    fogNear: 40,
    fogFar: 148,
    sunColor: '#fff0c4',
    sunIntensity: 2.55,
    hemiSky: '#98d8f8',
    hemiGround: '#b59467',
    hemiIntensity: 1.1,
    rimColor: '#ff966e',
    accentHex: '#0ea5e9',
    groundTint: '#c9ae80',
  },
};

export const BIOME_ORDER: BiomeId[] = ['dhaka', 'padma', 'sundarbans', 'coxsbazar'];

export const OUTFITS: Record<OutfitId, OutfitConfig> = {
  casual: {
    id: 'casual',
    label: 'Classic Shirt',
    shirtHex: '#a5b7d2',
    sleeveHex: '#94a8c7',
    trimHex: '#dce6f5',
    pantsHex: '#232c3d',
    shoeHex: '#e6e8ec',
    collarStyle: 'collar',
    costTaka: 0,
  },
  cricket: {
    id: 'cricket',
    label: 'Tiger Jersey',
    shirtHex: '#0f6b47',
    sleeveHex: '#0a4f34',
    trimHex: '#d92f3e',
    pantsHex: '#0d4a33',
    shoeHex: '#f5b82e',
    collarStyle: 'jersey',
    costTaka: 0,
  },
  panjabi: {
    id: 'panjabi',
    label: 'Boishakh Panjabi',
    shirtHex: '#f6efe4',
    sleeveHex: '#ebe0cf',
    trimHex: '#c82d3f',
    pantsHex: '#d8cec0',
    shoeHex: '#633822',
    collarStyle: 'panjabi',
    costTaka: 0,
  },
  jamdani: {
    id: 'jamdani',
    label: 'Jamdani Jacket',
    shirtHex: '#213a5e',
    sleeveHex: '#182b47',
    trimHex: '#e8a838',
    pantsHex: '#2b2429',
    shoeHex: '#e13b6c',
    collarStyle: 'jacket',
    costTaka: 0,
  },
};

export const OUTFIT_LIST: OutfitConfig[] = [
  OUTFITS.casual,
  OUTFITS.cricket,
  OUTFITS.panjabi,
  OUTFITS.jamdani,
];

export const DEFAULT_AVATAR: AvatarSettings = {
  sourceType: 'photo',
  photoDataUrl: DEFAULT_USER_PHOTO_URL,
  presetId: 'default-photo',
  outfitId: 'casual',
  skinTone: '#d39f7e',
  hairStyle: 'wavy',
  highContrastOutline: false,
};

export const DEFAULT_PROGRESS: PersistedProgress = {
  bestScore: 0,
  totalTaka: 0,
  totalHilsa: 0,
  longestRun: 0,
  runsPlayed: 0,
  hoverboards: 3,
  unlockedOutfits: ['casual', 'cricket', 'panjabi', 'jamdani'],
  avatar: DEFAULT_AVATAR,
  muted: false,
  audioMode: 'full',
};

export const STORAGE_KEY = 'bengal-dash-progress-v1';

export function loadProgress(): PersistedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, avatar: { ...DEFAULT_AVATAR } };
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const derivedMode: AudioMode =
      parsed.audioMode === 'full' || parsed.audioMode === 'sfx' || parsed.audioMode === 'muted'
        ? parsed.audioMode
        : parsed.muted
        ? 'muted'
        : 'full';
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      audioMode: derivedMode,
      muted: derivedMode === 'muted',
      avatar: {
        ...DEFAULT_AVATAR,
        ...(parsed.avatar ?? {}),
      },
      unlockedOutfits: ['casual', 'cricket', 'panjabi', 'jamdani'],
    };
  } catch {
    return { ...DEFAULT_PROGRESS, avatar: { ...DEFAULT_AVATAR } };
  }
}

export function saveProgress(progress: PersistedProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
