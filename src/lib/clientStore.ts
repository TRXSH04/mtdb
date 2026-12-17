import type { AppSettings, StoreData } from "@/types/mtdb";
import { DEFAULT_FONT_ID } from "@/lib/fonts";

const DB_NAME = "mtdb_browser_store";
const DB_VERSION = 1;
const STORE_NAME = "kv";
const STATE_KEY = "main_v1";

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: "nordic_slate",
  fontFamily: DEFAULT_FONT_ID,
  customBackground: {
    enabled: false,
    source: "",
    blur: 6,
    opacity: 0.25,
    size: "cover",
  },
  demoMode: true,
  autoSyncMinutes: 5,
  hasSeenIntro: false,
  favoriteThemes: [],
  recentComparedUsers: [],
};

export function createInitialStoreData(): StoreData {
  return {
    apeKey: "",
    profile: null,
    results: [],
    deletedIds: [],
    goals: [
      {
        id: "goal-time-60",
        title: "Break 110 WPM on 60s",
        mode: "time",
        mode2: "60",
        language: "all",
        targetWpm: 110,
        targetAcc: 96,
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
      },
      {
        id: "goal-time-15",
        title: "Sprint 130 WPM on 15s",
        mode: "time",
        mode2: "15",
        language: "all",
        targetWpm: 130,
        targetAcc: 95,
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 7,
      },
    ],
    presets: [],
    customThemes: [],
    settings: { ...DEFAULT_APP_SETTINGS },
    lastSyncAt: null,
  };
}

function normalizeStore(raw?: Partial<StoreData> | null): StoreData {
  const base = createInitialStoreData();
  if (!raw) return base;
  return {
    apeKey: typeof raw.apeKey === "string" ? raw.apeKey : base.apeKey,
    profile: raw.profile ?? null,
    results: Array.isArray(raw.results) ? raw.results : [],
    deletedIds: Array.isArray(raw.deletedIds) ? raw.deletedIds : [],
    goals: Array.isArray(raw.goals) ? raw.goals : base.goals,
    presets: Array.isArray(raw.presets) ? raw.presets : [],
    customThemes: Array.isArray(raw.customThemes) ? raw.customThemes : [],
    settings: {
      ...DEFAULT_APP_SETTINGS,
      ...(raw.settings ?? {}),
      customBackground: {
        ...DEFAULT_APP_SETTINGS.customBackground,
        ...(raw.settings?.customBackground ?? {}),
      },
    },
    lastSyncAt: raw.lastSyncAt ?? null,
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadClientStore(): Promise<StoreData> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        resolve(normalizeStore(req.result as Partial<StoreData> | undefined));
      };
      req.onerror = () => resolve(createInitialStoreData());
    });
  } catch {
    return createInitialStoreData();
  }
}

export async function saveClientStore(data: StoreData): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback ignored if private browsing blocks IndexedDB
  }
}
