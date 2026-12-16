import type { MonkeyTypeProfile, MonkeyTypeResult } from "@/types/mtdb";

// Deterministic pseudo-random generator so demo data stays stable across reloads
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDemoData(): {
  profile: MonkeyTypeProfile;
  results: MonkeyTypeResult[];
} {
  const rand = mulberry32(20261216);
  const now = Date.now();
  const totalTests = 165;
  const results: MonkeyTypeResult[] = [];

  const configs: Array<{
    mode: "time" | "words";
    mode2: string;
    language: string;
    punctuation: boolean;
    numbers: boolean;
    wpmOffset: number;
    duration: number;
    weight: number;
  }> = [
    { mode: "time", mode2: "60", language: "english", punctuation: false, numbers: false, wpmOffset: 0, duration: 60, weight: 0.34 },
    { mode: "time", mode2: "30", language: "english", punctuation: false, numbers: false, wpmOffset: 6, duration: 30, weight: 0.24 },
    { mode: "time", mode2: "15", language: "english", punctuation: false, numbers: false, wpmOffset: 13, duration: 15, weight: 0.16 },
    { mode: "time", mode2: "60", language: "english", punctuation: true, numbers: false, wpmOffset: -9, duration: 60, weight: 0.08 },
    { mode: "time", mode2: "60", language: "german", punctuation: false, numbers: false, wpmOffset: -6, duration: 60, weight: 0.06 },
    { mode: "words", mode2: "25", language: "english", punctuation: false, numbers: false, wpmOffset: 11, duration: 15, weight: 0.06 },
    { mode: "words", mode2: "50", language: "english", punctuation: false, numbers: false, wpmOffset: 4, duration: 30, weight: 0.04 },
    { mode: "words", mode2: "100", language: "english", punctuation: false, numbers: false, wpmOffset: -3, duration: 62, weight: 0.02 },
  ];

  const pickConfig = () => {
    const r = rand();
    let acc = 0;
    for (const c of configs) {
      acc += c.weight;
      if (r <= acc) return c;
    }
    return configs[0];
  };

  // Simulate realistic 75-day learning curve from ~82 WPM to ~106 WPM on 60s
  const spanMs = 75 * 24 * 60 * 60 * 1000;
  const pbByKey = new Map<string, number>();

  for (let i = 0; i < totalTests; i++) {
    const progress = i / (totalTests - 1); // 0 -> 1
    const timestamp = Math.round(
      now - spanMs * (1 - progress) - rand() * 1000 * 60 * 90
    );
    const cfg = pickConfig();

    // Base skill curve with realistic diminishing returns + daily variance
    const baseSkill = 82 + 24 * Math.pow(progress, 0.78);
    const noise = (rand() - 0.48) * 14;
    // Occasional bad test / outlier so user can test deleting outliers
    const isOutlier = i === 142 || i === 118;
    const rawCore = baseSkill + cfg.wpmOffset + noise + (isOutlier ? -24 : 0);

    const wpm = Math.max(48, Math.round(rawCore * 100) / 100);
    const accBase = 95.6 + progress * 1.4 + (rand() - 0.5) * 4.5 + (isOutlier ? -8 : 0);
    const acc = Math.min(100, Math.max(82, Math.round(accBase * 100) / 100));
    const rawWpm = Math.round((wpm + (100 - acc) * 1.35 + rand() * 3) * 100) / 100;
    const consistency = Math.min(
      95,
      Math.max(52, Math.round((71 + progress * 8 + (rand() - 0.5) * 14) * 100) / 100)
    );

    const key = `${cfg.mode}:${cfg.mode2}:${cfg.language}:${cfg.punctuation}:${cfg.numbers}`;
    const prevBest = pbByKey.get(key) ?? 0;
    const isPb = wpm > prevBest;
    if (isPb) pbByKey.set(key, wpm);

    results.push({
      _id: `demo-${i + 1}`,
      wpm,
      rawWpm,
      acc,
      consistency,
      mode: cfg.mode,
      mode2: cfg.mode2,
      language: cfg.language,
      punctuation: cfg.punctuation,
      numbers: cfg.numbers,
      restartCount: Math.floor(rand() * 3),
      testDuration: cfg.duration,
      isPb,
      timestamp,
    });
  }

  results.sort((a, b) => b.timestamp - a.timestamp);

  const totalSeconds = results.reduce((sum, r) => sum + (r.testDuration ?? 30), 0);

  return {
    profile: {
      name: "Demo Typist",
      typingStats: {
        completedTests: results.length,
        startedTests: results.length + 38,
        timeTyping: totalSeconds,
      },
      streak: 11,
      maxStreak: 19,
    },
    results,
  };
}
