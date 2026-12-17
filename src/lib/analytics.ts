import type { MonkeyTypeResult, PersonalGoal } from "@/types/mtdb";

export interface OverviewKpis {
  totalTests: number;
  bestWpm: number;
  bestWpmMeta: string;
  bestResultId: string | null;
  avgWpm: number;
  recentAvgWpm: number;
  wpmTrendDelta: number;
  avgAcc: number;
  recentAvgAcc: number;
  avgConsistency: number;
  totalTimeSeconds: number;
  currentStreakDays: number;
}

export interface PbMatrixRow {
  key: string;
  mode: string;
  mode2: string;
  language: string;
  punctuation: boolean;
  numbers: boolean;
  bestWpm: number;
  bestRaw: number;
  accAtPb: number;
  consistencyAtPb: number;
  avgWpm: number;
  testCount: number;
  pbTimestamp: number;
}

export interface TrendPoint {
  index: number;
  id: string;
  dateLabel: string;
  fullDate: string;
  timestamp: number;
  wpm: number;
  rawWpm: number;
  acc: number;
  consistency: number;
  rollingWpm: number;
  rollingAcc: number;
  pbSoFar: number;
  isNewPb: boolean;
  modeLabel: string;
}

export interface LearningCurveSummary {
  startAvgWpm: number;
  currentAvgWpm: number;
  netGainWpm: number;
  gainPerMonth: number;
  pbMilestones: Array<{
    id: string;
    timestamp: number;
    dateLabel: string;
    wpm: number;
    acc: number;
    modeLabel: string;
    gain: number;
  }>;
  weeklyBuckets: Array<{
    weekLabel: string;
    avgWpm: number;
    maxWpm: number;
    peakId: string;
    avgAcc: number;
    tests: number;
  }>;
}

export interface GoalProgress {
  goal: PersonalGoal;
  currentBestWpm: number;
  recentAvgWpm: number;
  matchingTests: number;
  progressPct: number;
  remainingWpm: number;
  achieved: boolean;
}

export interface HistogramBin {
  rangeLabel: string;
  minWpm: number;
  maxWpm: number;
  count: number;
  pct: number;
  isPeak: boolean;
}

export interface ComparisonEntry {
  label: string;
  avgWpm: number;
  bestWpm: number;
  avgAcc: number;
  avgConsistency: number;
  tests: number;
}

export interface ScatterPoint {
  id: string;
  wpm: number;
  acc: number;
  rawWpm: number;
  modeLabel: string;
  dateLabel: string;
  isPb: boolean;
}

export interface StaminaPoint {
  label: string;
  mode2: string;
  avgWpm: number;
  bestWpm: number;
  avgAcc: number;
  avgConsistency: number;
  tests: number;
  retentionPct: number;
}

export interface StaminaSummary {
  kind: "time" | "words";
  points: StaminaPoint[];
  staminaScore: number | null;
  dropOffWpm: number | null;
  shortestLabel: string | null;
  longestLabel: string | null;
  verdict: string;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function formatShortDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatFullDate(ts: number): string {
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getModeLabel(
  r: Pick<MonkeyTypeResult, "mode" | "mode2">
): string {
  if (r.mode === "time") return `${r.mode2}s`;
  if (r.mode === "words") return `${r.mode2}w`;
  if (String(r.mode).toLowerCase() === String(r.mode2).toLowerCase()) {
    return String(r.mode);
  }
  return `${r.mode} ${r.mode2}`;
}

export function computeStreakDays(results: MonkeyTypeResult[]): number {
  if (results.length === 0) return 0;
  const dayKeys = new Set<string>();
  for (const r of results) {
    const d = new Date(r.timestamp);
    dayKeys.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
  }
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  const todayKey = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
  if (!dayKeys.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const k = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
    if (!dayKeys.has(k)) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeOverviewKpis(results: MonkeyTypeResult[]): OverviewKpis {
  if (results.length === 0) {
    return {
      totalTests: 0,
      bestWpm: 0,
      bestWpmMeta: "No tests yet",
      bestResultId: null,
      avgWpm: 0,
      recentAvgWpm: 0,
      wpmTrendDelta: 0,
      avgAcc: 0,
      recentAvgAcc: 0,
      avgConsistency: 0,
      totalTimeSeconds: 0,
      currentStreakDays: 0,
    };
  }

  const sorted = [...results].sort((a, b) => b.timestamp - a.timestamp);
  let best = sorted[0];
  let sumWpm = 0;
  let sumAcc = 0;
  let sumCons = 0;
  let consCount = 0;
  let totalSec = 0;

  for (const r of sorted) {
    if (r.wpm > best.wpm) best = r;
    sumWpm += r.wpm;
    sumAcc += r.acc;
    if (r.consistency > 0) {
      sumCons += r.consistency;
      consCount++;
    }
    totalSec +=
      r.testDuration ?? (r.mode === "time" ? Number(r.mode2) || 30 : 30);
  }

  const recent10 = sorted.slice(0, Math.min(10, sorted.length));
  const prev10 = sorted.slice(10, Math.min(20, sorted.length));

  const recentAvgWpm =
    recent10.reduce((s, r) => s + r.wpm, 0) / recent10.length;
  const recentAvgAcc =
    recent10.reduce((s, r) => s + r.acc, 0) / recent10.length;
  const prevAvgWpm =
    prev10.length > 0
      ? prev10.reduce((s, r) => s + r.wpm, 0) / prev10.length
      : recentAvgWpm;

  return {
    totalTests: sorted.length,
    bestWpm: round1(best.wpm),
    bestWpmMeta: `${getModeLabel(best)} · ${best.language}`,
    bestResultId: best._id,
    avgWpm: round1(sumWpm / sorted.length),
    recentAvgWpm: round1(recentAvgWpm),
    wpmTrendDelta: round1(recentAvgWpm - prevAvgWpm),
    avgAcc: round1(sumAcc / sorted.length),
    recentAvgAcc: round1(recentAvgAcc),
    avgConsistency: consCount > 0 ? round1(sumCons / consCount) : 0,
    totalTimeSeconds: Math.round(totalSec),
    currentStreakDays: computeStreakDays(sorted),
  };
}

export function computePbMatrix(results: MonkeyTypeResult[]): PbMatrixRow[] {
  const groups = new Map<
    string,
    {
      mode: string;
      mode2: string;
      language: string;
      punctuation: boolean;
      numbers: boolean;
      best: MonkeyTypeResult;
      sumWpm: number;
      count: number;
    }
  >();

  for (const r of results) {
    const punc = Boolean(r.punctuation);
    const nums = Boolean(r.numbers);
    const key = `${r.mode}|${r.mode2}|${r.language}|${punc}|${nums}`;
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        mode: String(r.mode),
        mode2: String(r.mode2),
        language: String(r.language),
        punctuation: punc,
        numbers: nums,
        best: r,
        sumWpm: r.wpm,
        count: 1,
      });
    } else {
      existing.sumWpm += r.wpm;
      existing.count += 1;
      if (r.wpm > existing.best.wpm) {
        existing.best = r;
      }
    }
  }

  return Array.from(groups.entries())
    .map(([key, g]) => ({
      key,
      mode: g.mode,
      mode2: g.mode2,
      language: g.language,
      punctuation: g.punctuation,
      numbers: g.numbers,
      bestWpm: round1(g.best.wpm),
      bestRaw: round1(g.best.rawWpm),
      accAtPb: round1(g.best.acc),
      consistencyAtPb: round1(g.best.consistency),
      avgWpm: round1(g.sumWpm / g.count),
      testCount: g.count,
      pbTimestamp: g.best.timestamp,
    }))
    .sort((a, b) => b.testCount - a.testCount || b.bestWpm - a.bestWpm);
}

export function computeTrendSeries(
  results: MonkeyTypeResult[],
  windowSize = 10
): TrendPoint[] {
  const chronological = [...results].sort((a, b) => a.timestamp - b.timestamp);
  let pbSoFar = 0;

  return chronological.map((r, i) => {
    const start = Math.max(0, i - windowSize + 1);
    const slice = chronological.slice(start, i + 1);
    const rollingWpm =
      slice.reduce((s, item) => s + item.wpm, 0) / slice.length;
    const rollingAcc =
      slice.reduce((s, item) => s + item.acc, 0) / slice.length;
    const isNewPb = r.wpm > pbSoFar;
    if (isNewPb) pbSoFar = r.wpm;

    return {
      index: i + 1,
      id: r._id,
      dateLabel: formatShortDate(r.timestamp),
      fullDate: formatFullDate(r.timestamp),
      timestamp: r.timestamp,
      wpm: round1(r.wpm),
      rawWpm: round1(r.rawWpm),
      acc: round1(r.acc),
      consistency: round1(r.consistency),
      rollingWpm: round1(rollingWpm),
      rollingAcc: round1(rollingAcc),
      pbSoFar: round1(pbSoFar),
      isNewPb,
      modeLabel: getModeLabel(r),
    };
  });
}

export function computeLearningCurve(
  results: MonkeyTypeResult[]
): LearningCurveSummary {
  const chronological = [...results].sort((a, b) => a.timestamp - b.timestamp);
  if (chronological.length === 0) {
    return {
      startAvgWpm: 0,
      currentAvgWpm: 0,
      netGainWpm: 0,
      gainPerMonth: 0,
      pbMilestones: [],
      weeklyBuckets: [],
    };
  }

  const sampleSize = Math.min(
    15,
    Math.max(3, Math.floor(chronological.length / 4))
  );
  const firstSlice = chronological.slice(0, sampleSize);
  const lastSlice = chronological.slice(-sampleSize);

  const startAvgWpm = round1(
    firstSlice.reduce((s, r) => s + r.wpm, 0) / firstSlice.length
  );
  const currentAvgWpm = round1(
    lastSlice.reduce((s, r) => s + r.wpm, 0) / lastSlice.length
  );
  const netGainWpm = round1(currentAvgWpm - startAvgWpm);

  const spanDays = Math.max(
    1,
    (chronological[chronological.length - 1].timestamp -
      chronological[0].timestamp) /
      (1000 * 60 * 60 * 24)
  );
  const gainPerMonth = round1((netGainWpm / spanDays) * 30);

  const pbMilestones: LearningCurveSummary["pbMilestones"] = [];
  let runningBest = 0;
  for (const r of chronological) {
    if (r.wpm > runningBest) {
      const gain = runningBest === 0 ? 0 : round1(r.wpm - runningBest);
      runningBest = r.wpm;
      pbMilestones.push({
        id: r._id,
        timestamp: r.timestamp,
        dateLabel: formatShortDate(r.timestamp),
        wpm: round1(r.wpm),
        acc: round1(r.acc),
        modeLabel: getModeLabel(r),
        gain,
      });
    }
  }

  const buckets = new Map<
    string,
    {
      label: string;
      sortTs: number;
      sumWpm: number;
      maxWpm: number;
      peakId: string;
      sumAcc: number;
      count: number;
    }
  >();
  for (const r of chronological) {
    const d = new Date(r.timestamp);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.getFullYear(), d.getMonth(), diff);
    const key = `${monday.getFullYear()}-${monday.getMonth()}-${monday.getDate()}`;
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, {
        label: formatShortDate(monday.getTime()),
        sortTs: monday.getTime(),
        sumWpm: r.wpm,
        maxWpm: r.wpm,
        peakId: r._id,
        sumAcc: r.acc,
        count: 1,
      });
    } else {
      existing.sumWpm += r.wpm;
      if (r.wpm > existing.maxWpm) {
        existing.maxWpm = r.wpm;
        existing.peakId = r._id;
      }
      existing.sumAcc += r.acc;
      existing.count += 1;
    }
  }

  const weeklyBuckets = Array.from(buckets.values())
    .sort((a, b) => a.sortTs - b.sortTs)
    .map((b) => ({
      weekLabel: b.label,
      avgWpm: round1(b.sumWpm / b.count),
      maxWpm: round1(b.maxWpm),
      peakId: b.peakId,
      avgAcc: round1(b.sumAcc / b.count),
      tests: b.count,
    }));

  return {
    startAvgWpm,
    currentAvgWpm,
    netGainWpm,
    gainPerMonth,
    pbMilestones: pbMilestones.slice(-8).reverse(),
    weeklyBuckets,
  };
}

export function computeWpmHistogram(
  results: MonkeyTypeResult[],
  binSize = 5
): HistogramBin[] {
  if (results.length === 0) return [];
  const wpms = results.map((r) => r.wpm);
  const minBin = Math.floor(Math.min(...wpms) / binSize) * binSize;
  const maxBin = Math.floor(Math.max(...wpms) / binSize) * binSize;

  const counts = new Map<number, number>();
  for (let b = minBin; b <= maxBin; b += binSize) {
    counts.set(b, 0);
  }
  for (const w of wpms) {
    const bucket = Math.floor(w / binSize) * binSize;
    counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
  }

  const maxCount = Math.max(1, ...Array.from(counts.values()));
  return Array.from(counts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([start, count]) => ({
      rangeLabel: `${start}–${start + binSize}`,
      minWpm: start,
      maxWpm: start + binSize,
      count,
      pct: Math.round((count / results.length) * 100),
      isPeak: count === maxCount && count > 0,
    }));
}

export function computeModeComparison(
  results: MonkeyTypeResult[]
): ComparisonEntry[] {
  const map = new Map<
    string,
    { sumWpm: number; bestWpm: number; sumAcc: number; sumCons: number; consCount: number; count: number }
  >();

  for (const r of results) {
    const label = getModeLabel(r);
    const prev = map.get(label);
    if (!prev) {
      map.set(label, {
        sumWpm: r.wpm,
        bestWpm: r.wpm,
        sumAcc: r.acc,
        sumCons: r.consistency > 0 ? r.consistency : 0,
        consCount: r.consistency > 0 ? 1 : 0,
        count: 1,
      });
    } else {
      prev.sumWpm += r.wpm;
      prev.bestWpm = Math.max(prev.bestWpm, r.wpm);
      prev.sumAcc += r.acc;
      if (r.consistency > 0) {
        prev.sumCons += r.consistency;
        prev.consCount += 1;
      }
      prev.count += 1;
    }
  }

  return Array.from(map.entries())
    .map(([label, v]) => ({
      label,
      avgWpm: round1(v.sumWpm / v.count),
      bestWpm: round1(v.bestWpm),
      avgAcc: round1(v.sumAcc / v.count),
      avgConsistency: v.consCount > 0 ? round1(v.sumCons / v.consCount) : 0,
      tests: v.count,
    }))
    .sort((a, b) => b.tests - a.tests)
    .slice(0, 8);
}

export function computeLanguageComparison(
  results: MonkeyTypeResult[]
): ComparisonEntry[] {
  const map = new Map<
    string,
    { sumWpm: number; bestWpm: number; sumAcc: number; sumCons: number; consCount: number; count: number }
  >();

  for (const r of results) {
    const label = r.punctuation ? `${r.language} (@punc)` : r.language;
    const prev = map.get(label);
    if (!prev) {
      map.set(label, {
        sumWpm: r.wpm,
        bestWpm: r.wpm,
        sumAcc: r.acc,
        sumCons: r.consistency > 0 ? r.consistency : 0,
        consCount: r.consistency > 0 ? 1 : 0,
        count: 1,
      });
    } else {
      prev.sumWpm += r.wpm;
      prev.bestWpm = Math.max(prev.bestWpm, r.wpm);
      prev.sumAcc += r.acc;
      if (r.consistency > 0) {
        prev.sumCons += r.consistency;
        prev.consCount += 1;
      }
      prev.count += 1;
    }
  }

  return Array.from(map.entries())
    .map(([label, v]) => ({
      label,
      avgWpm: round1(v.sumWpm / v.count),
      bestWpm: round1(v.bestWpm),
      avgAcc: round1(v.sumAcc / v.count),
      avgConsistency: v.consCount > 0 ? round1(v.sumCons / v.consCount) : 0,
      tests: v.count,
    }))
    .sort((a, b) => b.tests - a.tests)
    .slice(0, 8);
}

export function computeAccuracyScatter(
  results: MonkeyTypeResult[]
): ScatterPoint[] {
  return [...results]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 250)
    .map((r) => ({
      id: r._id,
      wpm: round1(r.wpm),
      acc: round1(r.acc),
      rawWpm: round1(r.rawWpm),
      modeLabel: getModeLabel(r),
      dateLabel: formatShortDate(r.timestamp),
      isPb: Boolean(r.isPb),
    }));
}

export function computeGoalProgress(
  goals: PersonalGoal[],
  results: MonkeyTypeResult[]
): GoalProgress[] {
  return goals.map((goal) => {
    const matching = results
      .filter((r) => {
        if (String(r.mode) !== String(goal.mode)) return false;
        if (String(r.mode2) !== String(goal.mode2)) return false;
        if (
          goal.language &&
          goal.language !== "all" &&
          r.language !== goal.language
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.timestamp - a.timestamp);

    const eligibleForPb = goal.targetAcc
      ? matching.filter((r) => r.acc >= goal.targetAcc!)
      : matching;

    const currentBestWpm =
      eligibleForPb.length > 0
        ? round1(Math.max(...eligibleForPb.map((r) => r.wpm)))
        : matching.length > 0
        ? round1(Math.max(...matching.map((r) => r.wpm)))
        : 0;

    const recent = matching.slice(0, 10);
    const recentAvgWpm =
      recent.length > 0
        ? round1(recent.reduce((s, r) => s + r.wpm, 0) / recent.length)
        : 0;

    const progressPct = Math.min(
      100,
      goal.targetWpm > 0 ? Math.round((currentBestWpm / goal.targetWpm) * 100) : 0
    );
    const remainingWpm = round1(Math.max(0, goal.targetWpm - currentBestWpm));
    const achieved = currentBestWpm >= goal.targetWpm && eligibleForPb.length > 0;

    return {
      goal,
      currentBestWpm,
      recentAvgWpm,
      matchingTests: matching.length,
      progressPct,
      remainingWpm,
      achieved,
    };
  });
}

export function computeStaminaAnalysis(
  results: MonkeyTypeResult[],
  kind: "time" | "words"
): StaminaSummary {
  const orderedLengths =
    kind === "time" ? ["15", "30", "60", "120"] : ["10", "25", "50", "100"];
  const suffix = kind === "time" ? "s" : "w";

  const rawPoints: Omit<StaminaPoint, "retentionPct">[] = [];

  for (const len of orderedLengths) {
    const matching = results.filter(
      (r) => String(r.mode) === kind && String(r.mode2) === len
    );
    if (matching.length === 0) continue;

    let sumWpm = 0;
    let bestWpm = 0;
    let sumAcc = 0;
    let sumCons = 0;
    let consCount = 0;

    for (const r of matching) {
      sumWpm += r.wpm;
      if (r.wpm > bestWpm) bestWpm = r.wpm;
      sumAcc += r.acc;
      if (r.consistency > 0) {
        sumCons += r.consistency;
        consCount++;
      }
    }

    rawPoints.push({
      label: `${len}${suffix}`,
      mode2: len,
      avgWpm: round1(sumWpm / matching.length),
      bestWpm: round1(bestWpm),
      avgAcc: round1(sumAcc / matching.length),
      avgConsistency: consCount > 0 ? round1(sumCons / consCount) : 0,
      tests: matching.length,
    });
  }

  if (rawPoints.length === 0) {
    return {
      kind,
      points: [],
      staminaScore: null,
      dropOffWpm: null,
      shortestLabel: null,
      longestLabel: null,
      verdict: "Not enough data",
    };
  }

  const baselineAvg = rawPoints[0].avgWpm || 1;
  const points: StaminaPoint[] = rawPoints.map((pt) => ({
    ...pt,
    retentionPct: Math.round((pt.avgWpm / baselineAvg) * 100),
  }));

  if (points.length < 2) {
    return {
      kind,
      points,
      staminaScore: null,
      dropOffWpm: null,
      shortestLabel: points[0].label,
      longestLabel: null,
      verdict: "Try a longer test length to measure stamina",
    };
  }

  const shortest = points[0];
  const longest = points[points.length - 1];
  const staminaScore = Math.round((longest.avgWpm / (shortest.avgWpm || 1)) * 100);
  const dropOffWpm = round1(longest.avgWpm - shortest.avgWpm);

  let verdict = "High drop-off";
  if (staminaScore >= 94) verdict = "Iron endurance";
  else if (staminaScore >= 86) verdict = "Solid pacing";
  else if (staminaScore >= 76) verdict = "Sprint-leaning";

  return {
    kind,
    points,
    staminaScore,
    dropOffWpm,
    shortestLabel: shortest.label,
    longestLabel: longest.label,
    verdict,
  };
}
