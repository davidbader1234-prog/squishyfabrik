export type NavTab = 'home' | 'search' | 'settings' | 'account';

export type FireIntensity = 'gentle' | 'cozy' | 'roaring';

export type HearthMood = 'classic' | 'pine' | 'amber';

export type AppLanguage = string; // 'auto' or BCP-47 language code like 'de', 'en', 'fr', 'es', 'ja', etc.

export type RoomId = 'classic' | 'alpine' | 'wintergarten' | 'salon';

export type LocalizedStringMap = Record<string, string>;
export type LocalizedListMap = Record<string, string[]>;

export interface FireplaceSettings {
  language: AppLanguage;
  roomId: RoomId;
  intensity: FireIntensity;
  mood: HearthMood;
  soundEnabled: boolean;
  volume: number; // 0..1
  winterWind: boolean;
  snowfall: boolean;
  roomWarmth: number; // 0.3..1
  treeLightsIntensity: number; // 0..1
  sleepTimerSeconds: number | null; // null or total seconds
}

export interface CozySearchItem {
  id: string;
  title: LocalizedStringMap;
  subtitle: LocalizedStringMap;
  category: 'kamin' | 'rezepte' | 'klaenge';
  durationOrPrep: LocalizedStringMap;
  description: LocalizedStringMap;
  applyIntensity?: FireIntensity;
  applyMood?: HearthMood;
  applyWinterWind?: boolean;
  applyRoomId?: RoomId;
  recipeSteps?: LocalizedListMap;
  ingredients?: LocalizedListMap;
}

export interface UserProfile {
  name: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  avatarUrl: string;
  isAdmin: boolean;
  cozyMinutes: number;
  sessionsCount: number;
}

export interface PostFileItem {
  id: string;
  postId: string;
  authorId: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  downloadUrl?: string;
  order: number;
  createdAt?: unknown;
}

export interface CreatorPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string;
  authorIsAdmin: boolean;
  title: string;
  description: string;
  images: string[];
  fileCount: number;
  fileNames: string[];
  likesCount: number;
  downloadsCount?: number;
  createdAtMs: number;
}
