export type TestMode = "time" | "words" | "quote" | "zen" | "custom";

export interface MonkeyTypeResult {
  _id: string;
  wpm: number;
  rawWpm: number;
  acc: number;
  consistency: number;
  mode: TestMode | string;
  mode2: string | number;
  language: string;
  punctuation?: boolean;
  numbers?: boolean;
  lazyMode?: boolean;
  blindMode?: boolean;
  funbox?: string | string[];
  difficulty?: string;
  restartCount?: number;
  testDuration?: number;
  incompleteTestSeconds?: number;
  charStats?: [number, number, number, number];
  isPb?: boolean;
  timestamp: number;
  tags?: string[];
  quoteLength?: number;
}

export interface MonkeyTypeProfile {
  name: string;
  uid?: string;
  addedAt?: number;
  typingStats?: {
    completedTests: number;
    startedTests: number;
    timeTyping: number;
  };
  streak?: number;
  maxStreak?: number;
  xp?: number;
}

export interface PersonalGoal {
  id: string;
  title: string;
  mode: string;
  mode2: string;
  language?: string;
  targetWpm: number;
  targetAcc?: number;
  createdAt: number;
}

export interface CustomBackgroundSettings {
  enabled: boolean;
  source: string;
  blur: number;
  opacity: number;
  size: "cover" | "contain" | "max";
}

export interface ThemeDefinition {
  name: string;
  label: string;
  bgColor: string;
  mainColor: string;
  subColor: string;
  subAltColor: string;
  textColor: string;
  errorColor: string;
  isCustom?: boolean;
}

export interface MonkeyTypePreset {
  id: string;
  name: string;
  source: "monkeytype" | "imported";
  theme?: string;
  fontFamily?: string;
  customBackground?: Partial<CustomBackgroundSettings>;
  modeFilter?: string;
}

export interface AppSettings {
  theme: string;
  fontFamily: string;
  customBackground: CustomBackgroundSettings;
  demoMode: boolean;
  autoSyncMinutes: number;
  hasSeenIntro?: boolean;
  favoriteThemes?: string[];
  recentComparedUsers?: string[];
}

export interface PublicProfilePb {
  wpm: number;
  acc: number;
  raw: number;
}

export interface PublicProfilePreview {
  name: string;
  addedAt: number | null;
  completedTests: number;
  timeTyping: number;
  streak: number;
  maxStreak: number;
  bestWpm: number;
  timePbs: Record<string, PublicProfilePb | null>;
  wordsPbs: Record<string, PublicProfilePb | null>;
  fetchedAt: number;
}

export interface StoreData {
  apeKey: string;
  profile: MonkeyTypeProfile | null;
  publicPreview?: PublicProfilePreview | null;
  results: MonkeyTypeResult[];
  deletedIds: string[];
  goals: PersonalGoal[];
  presets: MonkeyTypePreset[];
  customThemes: ThemeDefinition[];
  settings: AppSettings;
  lastSyncAt: number | null;
}

export interface PublicStoreState {
  hasApeKey: boolean;
  apeKeyPreview: string;
  profile: MonkeyTypeProfile | null;
  results: MonkeyTypeResult[];
  deletedCount: number;
  goals: PersonalGoal[];
  presets: MonkeyTypePreset[];
  customThemes: ThemeDefinition[];
  settings: AppSettings;
  lastSyncAt: number | null;
}
