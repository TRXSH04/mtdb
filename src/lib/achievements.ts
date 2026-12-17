import type { MonkeyTypeResult } from "@/types/mtdb";
import { computeStreakDays } from "@/lib/analytics";

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: "volume" | "speed" | "accuracy" | "consistency";
  unlocked: boolean;
  progressText: string;
}

export function computeAchievements(
  results: MonkeyTypeResult[]
): AchievementBadge[] {
  const total = results.length;
  const maxWpm =
    results.length > 0 ? Math.max(...results.map((r) => r.wpm)) : 0;
  const streak = computeStreakDays(results);

  const hasPerfectAcc = results.some((r) => r.acc >= 100);
  const hasLaserFocus = results.some(
    (r) =>
      r.acc >= 98 &&
      ((r.mode === "time" && Number(r.mode2) >= 30) ||
        (r.mode === "words" && Number(r.mode2) >= 50))
  );
  const maxCons =
    results.length > 0 ? Math.max(...results.map((r) => r.consistency || 0)) : 0;
  const languages = new Set(results.map((r) => r.language));
  const hasPunctuation = results.some((r) => Boolean(r.punctuation));

  return [
    {
      id: "tests-10",
      title: "First Steps",
      description: "Complete 10 typing tests",
      category: "volume",
      unlocked: total >= 10,
      progressText: `${Math.min(total, 10)}/10`,
    },
    {
      id: "tests-100",
      title: "Centurion",
      description: "Complete 100 typing tests",
      category: "volume",
      unlocked: total >= 100,
      progressText: `${Math.min(total, 100)}/100`,
    },
    {
      id: "tests-500",
      title: "Dedicated Grinder",
      description: "Complete 500 typing tests",
      category: "volume",
      unlocked: total >= 500,
      progressText: `${Math.min(total, 500)}/500`,
    },
    {
      id: "tests-1000",
      title: "1K Club",
      description: "Complete 1,000 typing tests",
      category: "volume",
      unlocked: total >= 1000,
      progressText: `${Math.min(total, 1000)}/1000`,
    },
    {
      id: "speed-60",
      title: "Cruising Speed",
      description: "Reach 60+ WPM in any test",
      category: "speed",
      unlocked: maxWpm >= 60,
      progressText: `${Math.min(Math.round(maxWpm), 60)}/60 wpm`,
    },
    {
      id: "speed-80",
      title: "Fast Fingers",
      description: "Reach 80+ WPM in any test",
      category: "speed",
      unlocked: maxWpm >= 80,
      progressText: `${Math.min(Math.round(maxWpm), 80)}/80 wpm`,
    },
    {
      id: "speed-100",
      title: "100 WPM Club",
      description: "Break the 100 WPM barrier",
      category: "speed",
      unlocked: maxWpm >= 100,
      progressText: `${Math.min(Math.round(maxWpm), 100)}/100 wpm`,
    },
    {
      id: "speed-130",
      title: "Godspeed",
      description: "Hit 130+ WPM in any test",
      category: "speed",
      unlocked: maxWpm >= 130,
      progressText: `${Math.min(Math.round(maxWpm), 130)}/130 wpm`,
    },
    {
      id: "acc-98",
      title: "Laser Focus",
      description: "98%+ accuracy on a 30s+ or 50w+ test",
      category: "accuracy",
      unlocked: hasLaserFocus,
      progressText: hasLaserFocus ? "Unlocked" : "30s+ @ 98%",
    },
    {
      id: "acc-100",
      title: "Flawless Run",
      description: "Finish a test with 100% accuracy",
      category: "accuracy",
      unlocked: hasPerfectAcc,
      progressText: hasPerfectAcc ? "100% acc" : "0/1",
    },
    {
      id: "cons-85",
      title: "Metronome",
      description: "Hit 85%+ consistency in a test",
      category: "consistency",
      unlocked: maxCons >= 85,
      progressText: `${Math.min(Math.round(maxCons), 85)}/85%`,
    },
    {
      id: "streak-7",
      title: "Week Warrior",
      description: "Hold a 7-day typing streak",
      category: "consistency",
      unlocked: streak >= 7,
      progressText: `${Math.min(streak, 7)}/7 days`,
    },
    {
      id: "variety-punc",
      title: "Real-World Typist",
      description: "Complete a run with punctuation enabled",
      category: "accuracy",
      unlocked: hasPunctuation,
      progressText: hasPunctuation ? "@punc done" : "Try @punc",
    },
    {
      id: "variety-lang",
      title: "Polyglot",
      description: "Type in at least 2 different languages",
      category: "volume",
      unlocked: languages.size >= 2,
      progressText: `${Math.min(languages.size, 2)}/2 langs`,
    },
  ];
}
