import type {
  CustomBackgroundSettings,
  MonkeyTypePreset,
  MonkeyTypeProfile,
  MonkeyTypeResult,
} from "@/types/mtdb";
import { matchFontId } from "@/lib/fonts";

const API_BASE = "https://api.monkeytype.com";

interface MonkeyTypeApiEnvelope<T> {
  message?: string;
  data?: T;
}

export interface RawMonkeyTypeConfig {
  theme?: string;
  fontFamily?: string;
  customBackground?: string;
  customBackgroundSize?: "cover" | "contain" | "max";
  customBackgroundFilter?: number[]; // [blur, brightness, saturate, opacity]
  mode?: string;
  time?: number;
  words?: number;
}

interface RawMonkeyTypePreset {
  _id?: string;
  name?: string;
  config?: RawMonkeyTypeConfig;
}

export function parseMonkeyTypeConfigToPreset(
  name: string,
  config: RawMonkeyTypeConfig,
  source: "monkeytype" | "imported",
  id?: string
): MonkeyTypePreset {
  const filter = Array.isArray(config.customBackgroundFilter)
    ? config.customBackgroundFilter
    : undefined;

  let customBackground: Partial<CustomBackgroundSettings> | undefined;
  if (typeof config.customBackground === "string" && config.customBackground.trim()) {
    const rawBlur = typeof filter?.[0] === "number" ? filter[0] : 4;
    const rawOpacity = typeof filter?.[3] === "number" ? filter[3] : 0.3;
    customBackground = {
      enabled: true,
      source: config.customBackground.trim(),
      blur: Math.max(0, Math.min(24, Math.round(rawBlur))),
      opacity: Math.max(0.05, Math.min(0.85, rawOpacity)),
      size:
        config.customBackgroundSize === "contain" ||
        config.customBackgroundSize === "max"
          ? config.customBackgroundSize
          : "cover",
    };
  }

  let modeFilter: string | undefined;
  if (config.mode === "time" && config.time) {
    modeFilter = `time:${config.time}`;
  } else if (config.mode === "words" && config.words) {
    modeFilter = `words:${config.words}`;
  }

  return {
    id: id || `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || "MonkeyType Preset",
    source,
    theme: typeof config.theme === "string" ? config.theme.trim() : undefined,
    fontFamily: matchFontId(config.fontFamily),
    customBackground,
    modeFilter,
  };
}

async function mtFetch<T>(endpoint: string, apeKey: string): Promise<T> {
  const cleanKey = apeKey.trim().replace(/^ApeKey\s+/i, "");
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: "GET",
    headers: {
      Authorization: `ApeKey ${cleanKey}`,
      Accept: "application/json",
      "User-Agent": "mtdb-local-dashboard/2.0",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = "";
    try {
      const body = (await res.json()) as { message?: string };
      detail = body.message ? ` — ${body.message}` : "";
    } catch {
      // ignore json parse failure
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `MonkeyType rejected your ApeKey (${res.status})${detail}. Make sure the key is active in MonkeyType Settings → Account → Ape Keys.`
      );
    }
    if (res.status === 429) {
      throw new Error(
        `MonkeyType rate limit reached (429)${detail}. Wait a minute and try syncing again.`
      );
    }
    throw new Error(`MonkeyType API error (${res.status})${detail}`);
  }

  const json = (await res.json()) as MonkeyTypeApiEnvelope<T>;
  return (json.data ?? (json as unknown as T)) as T;
}

export async function syncFromMonkeyType(
  apeKey: string,
  options?: { onOrAfterTimestamp?: number; fullSync?: boolean }
): Promise<{
  results: MonkeyTypeResult[];
  profile: MonkeyTypeProfile | null;
  presets: MonkeyTypePreset[];
}> {
  const allResults: MonkeyTypeResult[] = [];
  const pageSize = 1000;
  const maxPages = options?.fullSync ? 5 : 2;

  for (let page = 0; page < maxPages; page++) {
    const params = new URLSearchParams();
    params.set("limit", String(pageSize));
    if (page > 0) {
      params.set("offset", String(page * pageSize));
    }
    if (options?.onOrAfterTimestamp && !options?.fullSync && page === 0) {
      params.set("onOrAfterTimestamp", String(options.onOrAfterTimestamp));
    }

    const batch = await mtFetch<MonkeyTypeResult[]>(
      `/results?${params.toString()}`,
      apeKey
    );

    if (!Array.isArray(batch) || batch.length === 0) break;

    for (const item of batch) {
      if (
        item &&
        typeof item.wpm === "number" &&
        typeof item.timestamp === "number"
      ) {
        allResults.push({
          ...item,
          _id: String(item._id ?? `${item.timestamp}-${item.wpm}`),
          mode: String(item.mode ?? "time"),
          mode2: String(item.mode2 ?? "60"),
          language: String(item.language ?? "english"),
          rawWpm: typeof item.rawWpm === "number" ? item.rawWpm : item.wpm,
          acc: typeof item.acc === "number" ? item.acc : 100,
          consistency:
            typeof item.consistency === "number" ? item.consistency : 0,
        });
      }
    }

    if (batch.length < pageSize) break;
  }

  // Fetch optional profile stats, streak & presets without failing the sync
  const [statsRes, streakRes, presetsRes] = await Promise.allSettled([
    mtFetch<{
      completedTests?: number;
      startedTests?: number;
      timeTyping?: number;
    }>("/users/stats", apeKey),
    mtFetch<{ length?: number; maxLength?: number }>("/users/streak", apeKey),
    mtFetch<RawMonkeyTypePreset[]>("/presets", apeKey),
  ]);

  let profile: MonkeyTypeProfile | null = null;
  if (statsRes.status === "fulfilled" || streakRes.status === "fulfilled") {
    const stats = statsRes.status === "fulfilled" ? statsRes.value : undefined;
    const streak =
      streakRes.status === "fulfilled" ? streakRes.value : undefined;
    profile = {
      name: "MonkeyType Account",
      typingStats: stats
        ? {
            completedTests: stats.completedTests ?? allResults.length,
            startedTests: stats.startedTests ?? allResults.length,
            timeTyping: stats.timeTyping ?? 0,
          }
        : undefined,
      streak: streak?.length,
      maxStreak: streak?.maxLength,
    };
  }

  const presets: MonkeyTypePreset[] = [];
  if (presetsRes.status === "fulfilled" && Array.isArray(presetsRes.value)) {
    for (const raw of presetsRes.value) {
      if (raw && raw.name && raw.config) {
        presets.push(
          parseMonkeyTypeConfigToPreset(
            raw.name,
            raw.config,
            "monkeytype",
            raw._id ? `mt-${raw._id}` : undefined
          )
        );
      }
    }
  }

  return { results: allResults, profile, presets };
}
