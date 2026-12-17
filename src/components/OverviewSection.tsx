"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  Flame,
  KeyRound,
  Target,
  Trophy,
  User,
  X,
} from "lucide-react";
import type { GoalProgress, OverviewKpis, PbMatrixRow } from "@/lib/analytics";
import type { DashboardTab } from "@/components/CommandLine";
import type { MonkeyTypeResult, PublicProfilePreview } from "@/types/mtdb";
import { motion } from "framer-motion";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { AnimatedNumber } from "@/components/AnimatedNumber";

interface OverviewSectionProps {
  results: MonkeyTypeResult[];
  kpis: OverviewKpis;
  pbMatrix: PbMatrixRow[];
  goalProgress: GoalProgress[];
  publicPreview?: PublicProfilePreview | null;
  onOpenWelcome?: () => void;
  onExitPublicPreview?: () => void;
  onNavigate: (tab: DashboardTab) => void;
  onInspectMode: (modeFilter: string) => void;
  onInspectTestById: (id: string) => void;
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

export function OverviewSection({
  results,
  kpis,
  pbMatrix,
  goalProgress,
  publicPreview,
  onOpenWelcome,
  onExitPublicPreview,
  onNavigate,
  onInspectMode,
  onInspectTestById,
}: OverviewSectionProps) {
  const [matrixMode, setMatrixMode] = useState<string>("all");
  const [matrixLang, setMatrixLang] = useState<string>("all");

  const languages = useMemo(() => {
    const set = new Set(pbMatrix.map((r) => r.language));
    return ["all", ...Array.from(set).sort()];
  }, [pbMatrix]);

  const filteredPb = useMemo(() => {
    return pbMatrix.filter((row) => {
      if (matrixMode !== "all" && row.mode !== matrixMode) return false;
      if (matrixLang !== "all" && row.language !== matrixLang) return false;
      return true;
    });
  }, [pbMatrix, matrixMode, matrixLang]);

  const isPublicPreview = Boolean(publicPreview);

  return (
    <div className="space-y-6">
      {/* Public Profile Preview Banner */}
      {publicPreview && (
        <section
          className="surface-card rounded-3xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 border"
          style={{
            borderColor:
              "color-mix(in srgb, var(--main-color) 32%, transparent)",
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--main-color) 16%, transparent)",
                color: "var(--main-color)",
              }}
            >
              <User className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold flex flex-wrap items-center gap-2">
                <span>Public Profile: {publicPreview.name}</span>
                {publicPreview.maxStreak > 0 && (
                  <span className="text-[11px] font-mono-num text-sub">
                    · max streak {publicPreview.maxStreak}d
                  </span>
                )}
              </div>
              <p className="text-xs text-sub mt-0.5">
                MonkeyType&apos;s public API only exposes PBs, streak &amp;
                totals. Connect an ApeKey or import CSV to unlock full history,
                heatmap &amp; progress charts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenWelcome && (
              <button
                type="button"
                onClick={onOpenWelcome}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-main inline-flex items-center gap-1.5 transition-all active:scale-95"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Connect ApeKey / CSV</span>
              </button>
            )}
            {onExitPublicPreview && (
              <button
                type="button"
                onClick={onExitPublicPreview}
                className="px-3 py-1.5 rounded-full text-xs font-medium border hover:border-[color:var(--main-color)] text-sub hover:text-[color:var(--text-color)] inline-flex items-center gap-1 transition-all active:scale-95"
                style={{ backgroundColor: "var(--bg-color)" }}
                title="Exit public preview"
              >
                <X className="w-3.5 h-3.5" />
                <span>Exit</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          disabled={!kpis.bestResultId}
          onClick={() => kpis.bestResultId && onInspectTestById(kpis.bestResultId)}
          className="surface-card rounded-3xl p-5 col-span-2 lg:col-span-1 text-left transition-all hover:border-[color:var(--main-color)] active:scale-[0.98] disabled:opacity-100"
          title="Click to inspect or delete this run"
        >
          <div className="flex items-center justify-between text-xs text-sub mb-2">
            <span>Best speed</span>
            <Trophy className="w-3.5 h-3.5 text-main" />
          </div>
          <div className="text-3xl font-mono-num font-bold text-main">
            <AnimatedNumber value={kpis.bestWpm} decimals={1} />
            <span className="text-xs font-normal text-sub ml-1.5">wpm</span>
          </div>
          <div className="text-xs text-sub mt-1.5 truncate">
            {kpis.bestWpmMeta}
          </div>
        </button>

        <div className="surface-card rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs text-sub mb-2">
            <span>Last 10 avg</span>
            {!isPublicPreview && kpis.wpmTrendDelta !== 0 && (
              <span
                className="inline-flex items-center gap-0.5 font-mono-num text-xs px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor:
                    kpis.wpmTrendDelta > 0
                      ? "color-mix(in srgb, var(--main-color) 14%, transparent)"
                      : "color-mix(in srgb, var(--error-color) 14%, transparent)",
                  color:
                    kpis.wpmTrendDelta > 0
                      ? "var(--main-color)"
                      : "var(--error-color)",
                }}
              >
                {kpis.wpmTrendDelta > 0 ? (
                  <ArrowUpRight className="w-3 h-3" />
                ) : (
                  <ArrowDownRight className="w-3 h-3" />
                )}
                {kpis.wpmTrendDelta > 0 ? "+" : ""}
                {kpis.wpmTrendDelta}
              </span>
            )}
          </div>
          {isPublicPreview ? (
            <>
              <div className="text-3xl font-mono-num font-bold text-sub">—</div>
              <div className="text-xs text-sub mt-1.5">Requires ApeKey / CSV</div>
            </>
          ) : (
            <>
              <div className="text-3xl font-mono-num font-bold">
                <AnimatedNumber value={kpis.recentAvgWpm} decimals={1} />
                <span className="text-xs font-normal text-sub ml-1.5">wpm</span>
              </div>
              <div className="text-xs text-sub mt-1.5">
                All-time avg {kpis.avgWpm} wpm
              </div>
            </>
          )}
        </div>

        <div className="surface-card rounded-3xl p-5">
          <div className="text-xs text-sub mb-2">Accuracy</div>
          {isPublicPreview && kpis.recentAvgAcc === 0 ? (
            <>
              <div className="text-3xl font-mono-num font-bold text-sub">—</div>
              <div className="text-xs text-sub mt-1.5">No public PBs yet</div>
            </>
          ) : (
            <>
              <div className="text-3xl font-mono-num font-bold">
                <AnimatedNumber value={kpis.recentAvgAcc} decimals={1} />
                <span className="text-base font-normal text-sub">%</span>
              </div>
              <div className="text-xs text-sub mt-1.5">
                {isPublicPreview ? "Avg across public PBs" : `All-time ${kpis.avgAcc}%`}
              </div>
            </>
          )}
        </div>

        <div className="surface-card rounded-3xl p-5">
          <div className="text-xs text-sub mb-2">Consistency</div>
          {isPublicPreview ? (
            <>
              <div className="text-3xl font-mono-num font-bold text-sub">—</div>
              <div className="text-xs text-sub mt-1.5">Requires ApeKey / CSV</div>
            </>
          ) : (
            <>
              <div className="text-3xl font-mono-num font-bold">
                <AnimatedNumber value={kpis.avgConsistency} decimals={1} />
                <span className="text-base font-normal text-sub">%</span>
              </div>
              <div className="text-xs text-sub mt-1.5">
                Across {kpis.totalTests} tests
              </div>
            </>
          )}
        </div>

        <div className="surface-card rounded-3xl p-5 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-sub mb-2">
            <span>Time & streak</span>
            <Flame className="w-3.5 h-3.5 text-main" />
          </div>
          <div className="text-3xl font-mono-num font-bold">
            {formatDuration(kpis.totalTimeSeconds)}
          </div>
          <div className="text-xs text-sub mt-1.5">
            {kpis.currentStreakDays} day streak · {kpis.totalTests} completed
          </div>
        </div>
      </section>

      {/* Activity Heatmap (hidden in public preview since public API lacks run timestamps) */}
      {!isPublicPreview && <ActivityHeatmap results={results} />}

      {/* Active Goals (Full Width) */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Target className="w-4 h-4 text-main" />
            <span>Active Goals</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("goals")}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer hover:border-[color:var(--main-color)] hover:text-main active:scale-95"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--bg-color) 65%, transparent)",
              color: "var(--text-color)",
            }}
          >
            <span>Manage goals</span>
            <ChevronRight className="w-3.5 h-3.5 text-main" />
          </button>
        </div>

        {goalProgress.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 py-1">
            <p className="text-sm text-sub">
              No goals yet. Set a WPM target in the Goals tab to track your
              climb.
            </p>
            <button
              type="button"
              onClick={() => onNavigate("goals")}
              className="px-4 py-1.5 rounded-full text-xs font-semibold bg-main transition-all cursor-pointer hover:opacity-90 active:scale-95"
            >
              Add your first goal
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {goalProgress.slice(0, 6).map((item) => (
              <div
                key={item.goal.id}
                className="rounded-2xl p-4 space-y-2.5"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--bg-color) 52%, transparent)",
                }}
              >
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium truncate">{item.goal.title}</span>
                  <span className="font-mono-num text-sub shrink-0">
                    <span className="text-main font-semibold">
                      {item.currentBestWpm}
                    </span>
                    /{item.goal.targetWpm}
                  </span>
                </div>
                <div
                  className="h-2 w-full rounded-full overflow-hidden"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--sub-color) 18%, transparent)",
                  }}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.progressPct}%` }}
                    transition={{ type: "spring", stiffness: 160, damping: 24 }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: "var(--main-color)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Personal Bests Matrix */}
      <section className="surface-card rounded-3xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b">
          <div>
            <h2 className="text-base font-semibold">Personal Bests Matrix</h2>
            <p className="text-xs text-sub mt-0.5">
              Every mode, language, and modifier combination in one clear table
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "time", "words"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMatrixMode(m)}
                className="px-3.5 py-1.5 rounded-full text-xs font-mono-num transition-colors"
                style={{
                  backgroundColor:
                    matrixMode === m
                      ? "var(--main-color)"
                      : "color-mix(in srgb, var(--bg-color) 60%, transparent)",
                  color:
                    matrixMode === m ? "var(--bg-color)" : "var(--sub-color)",
                }}
              >
                {m}
              </button>
            ))}

            {languages.length > 2 && (
              <select
                value={matrixLang}
                onChange={(e) => setMatrixLang(e.target.value)}
                className="px-3.5 py-1.5 rounded-full text-xs font-mono-num outline-none border"
                style={{
                  backgroundColor: "var(--bg-color)",
                  color: "var(--text-color)",
                }}
              >
                {languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang === "all" ? "all languages" : lang}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-sub border-b">
                <th className="py-3.5 px-6 font-medium">Mode</th>
                <th className="py-3.5 px-4 font-medium">Language</th>
                <th className="py-3.5 px-4 font-medium">Modifiers</th>
                <th className="py-3.5 px-4 font-medium text-right">Best WPM</th>
                <th className="py-3.5 px-4 font-medium text-right">Raw</th>
                <th className="py-3.5 px-4 font-medium text-right">Accuracy</th>
                <th className="py-3.5 px-4 font-medium text-right">
                  Consistency
                </th>
                <th className="py-3.5 px-4 font-medium text-right">Avg WPM</th>
                <th className="py-3.5 px-6 font-medium text-right">Tests</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredPb.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-sm text-sub"
                  >
                    No results match this filter.
                  </td>
                </tr>
              ) : (
                filteredPb.map((row) => (
                  <tr
                    key={row.key}
                    onClick={() => {
                      if (!isPublicPreview) {
                        onInspectMode(`${row.mode}:${row.mode2}`);
                      }
                    }}
                    className={`transition-colors ${
                      isPublicPreview
                        ? "hover:bg-white/[0.02]"
                        : "hover:bg-white/[0.04] cursor-pointer"
                    }`}
                    title={
                      isPublicPreview
                        ? "Connect ApeKey or CSV to inspect mode progress"
                        : `Open ${row.mode} ${row.mode2} in Progress`
                    }
                  >
                    <td className="py-3.5 px-6 font-mono-num font-medium">
                      {row.mode === "time"
                        ? `${row.mode2}s`
                        : row.mode === "words"
                        ? `${row.mode2} words`
                        : `${row.mode} ${row.mode2}`}
                    </td>
                    <td className="py-3.5 px-4 text-sub">{row.language}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        {row.punctuation && (
                          <span
                            className="text-[11px] font-mono-num px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor:
                                "color-mix(in srgb, var(--main-color) 14%, transparent)",
                              color: "var(--main-color)",
                            }}
                          >
                            @punc
                          </span>
                        )}
                        {row.numbers && (
                          <span
                            className="text-[11px] font-mono-num px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor:
                                "color-mix(in srgb, var(--main-color) 14%, transparent)",
                              color: "var(--main-color)",
                            }}
                          >
                            #num
                          </span>
                        )}
                        {!row.punctuation && !row.numbers && (
                          <span className="text-xs text-sub">—</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-main">
                      {row.bestWpm}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-sub">
                      {row.bestRaw}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num">
                      {row.accAtPb}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-sub">
                      {row.consistencyAtPb > 0
                        ? `${row.consistencyAtPb}%`
                        : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num">
                      {row.avgWpm}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono-num text-sub">
                      {row.testCount}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
