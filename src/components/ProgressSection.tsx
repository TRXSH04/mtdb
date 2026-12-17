"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import {
  Award,
  BarChart3,
  Crosshair,
  Gauge,
  GitCompare,
  TrendingUp,
} from "lucide-react";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import type { MonkeyTypeResult } from "@/types/mtdb";
import {
  computeAccuracyScatter,
  computeLanguageComparison,
  computeLearningCurve,
  computeModeComparison,
  computeStaminaAnalysis,
  computeTrendSeries,
  computeWpmHistogram,
} from "@/lib/analytics";

interface ProgressSectionProps {
  results: MonkeyTypeResult[];
  allResults: MonkeyTypeResult[];
  onInspectTestById: (id: string) => void;
}

type DateRange = "7d" | "30d" | "90d" | "all";

const TOOLTIP_STYLE = {
  backgroundColor: "var(--sub-alt-color)",
  border: "1px solid color-mix(in srgb, var(--sub-color) 24%, transparent)",
  borderRadius: "16px",
  fontSize: "12px",
  color: "var(--text-color)",
};

export function ProgressSection({
  results,
  allResults,
  onInspectTestById,
}: ProgressSectionProps) {
  const [range, setRange] = useState<DateRange>("all");
  const [showRaw, setShowRaw] = useState(false);
  const [showAcc, setShowAcc] = useState(true);
  const [showPbLine, setShowPbLine] = useState(true);
  const [compareBy, setCompareBy] = useState<"mode" | "language">("mode");
  const [staminaKind, setStaminaKind] = useState<"time" | "words">("time");

  const rangedResults = useMemo(() => {
    if (range === "all") return results;
    const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return results.filter((r) => r.timestamp >= cutoff);
  }, [results, range]);

  const trend = useMemo(
    () => computeTrendSeries(rangedResults, 10),
    [rangedResults]
  );
  const learning = useMemo(
    () => computeLearningCurve(rangedResults),
    [rangedResults]
  );
  const histogram = useMemo(
    () => computeWpmHistogram(rangedResults, 5),
    [rangedResults]
  );
  const scatter = useMemo(
    () => computeAccuracyScatter(rangedResults),
    [rangedResults]
  );
  const comparison = useMemo(
    () =>
      compareBy === "mode"
        ? computeModeComparison(allResults)
        : computeLanguageComparison(allResults),
    [allResults, compareBy]
  );
  const stamina = useMemo(
    () => computeStaminaAnalysis(allResults, staminaKind),
    [allResults, staminaKind]
  );

  return (
    <div className="space-y-6">
      {/* Learning Curve Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-3xl p-5">
          <div className="text-xs text-sub mb-1.5">Starting baseline</div>
          <div className="text-2xl font-mono-num font-bold">
            <AnimatedNumber value={learning.startAvgWpm} decimals={1} />
            <span className="text-xs font-normal text-sub ml-1">wpm</span>
          </div>
          <div className="text-xs text-sub mt-1">Early tests average</div>
        </div>

        <div className="surface-card rounded-3xl p-5">
          <div className="text-xs text-sub mb-1.5">Current pace</div>
          <div className="text-2xl font-mono-num font-bold text-main">
            <AnimatedNumber value={learning.currentAvgWpm} decimals={1} />
            <span className="text-xs font-normal text-sub ml-1">wpm</span>
          </div>
          <div className="text-xs text-sub mt-1">Recent tests average</div>
        </div>

        <div className="surface-card rounded-3xl p-5">
          <div className="text-xs text-sub mb-1.5">Net improvement</div>
          <div
            className="text-2xl font-mono-num font-bold"
            style={{
              color:
                learning.netGainWpm >= 0
                  ? "var(--main-color)"
                  : "var(--error-color)",
            }}
          >
            {learning.netGainWpm >= 0 ? "+" : ""}
            <AnimatedNumber value={learning.netGainWpm} decimals={1} />
            <span className="text-xs font-normal text-sub ml-1">wpm</span>
          </div>
          <div className="text-xs text-sub mt-1">Over selected range</div>
        </div>

        <div className="surface-card rounded-3xl p-5">
          <div className="text-xs text-sub mb-1.5">Growth rate</div>
          <div className="text-2xl font-mono-num font-bold">
            {learning.gainPerMonth >= 0 ? "+" : ""}
            <AnimatedNumber value={learning.gainPerMonth} decimals={1} />
            <span className="text-xs font-normal text-sub ml-1">wpm/mo</span>
          </div>
          <div className="text-xs text-sub mt-1">
            {rangedResults.length} tests in range
          </div>
        </div>
      </section>

      {/* Main WPM & Trendline Chart */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">
              Speed, Trendline & Accuracy
            </h2>
            <p className="text-xs text-sub mt-0.5">
              10-test moving average · click any point on the chart to inspect
              or delete that run
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowRaw((v) => !v)}
              className="px-3 py-1 rounded-full text-xs font-mono-num border transition-all hover:border-[color:var(--main-color)] active:scale-95"
              style={{
                backgroundColor: showRaw
                  ? "color-mix(in srgb, var(--main-color) 14%, transparent)"
                  : "color-mix(in srgb, var(--bg-color) 55%, transparent)",
                borderColor: showRaw ? "var(--main-color)" : undefined,
                color: showRaw ? "var(--main-color)" : "var(--sub-color)",
              }}
            >
              Raw
            </button>
            <button
              type="button"
              onClick={() => setShowAcc((v) => !v)}
              className="px-3 py-1 rounded-full text-xs font-mono-num border transition-all hover:border-[color:var(--main-color)] active:scale-95"
              style={{
                backgroundColor: showAcc
                  ? "color-mix(in srgb, var(--main-color) 14%, transparent)"
                  : "color-mix(in srgb, var(--bg-color) 55%, transparent)",
                borderColor: showAcc ? "var(--main-color)" : undefined,
                color: showAcc ? "var(--main-color)" : "var(--sub-color)",
              }}
            >
              Accuracy
            </button>
            <button
              type="button"
              onClick={() => setShowPbLine((v) => !v)}
              className="px-3 py-1 rounded-full text-xs font-mono-num border transition-all hover:border-[color:var(--main-color)] active:scale-95"
              style={{
                backgroundColor: showPbLine
                  ? "color-mix(in srgb, var(--main-color) 14%, transparent)"
                  : "color-mix(in srgb, var(--bg-color) 55%, transparent)",
                borderColor: showPbLine ? "var(--main-color)" : undefined,
                color: showPbLine ? "var(--main-color)" : "var(--sub-color)",
              }}
            >
              PB Curve
            </button>

            <div className="w-px h-4 bg-white/10 mx-1" />

            {(["7d", "30d", "90d", "all"] as DateRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className="px-3 py-1 rounded-full text-xs font-mono-num transition-all hover:opacity-90 active:scale-95"
                style={{
                  backgroundColor:
                    range === r
                      ? "var(--main-color)"
                      : "color-mix(in srgb, var(--bg-color) 60%, transparent)",
                  color: range === r ? "var(--bg-color)" : "var(--sub-color)",
                }}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[310px] w-full">
          {trend.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-sub">
              No tests in this date range.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={trend}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                style={{ cursor: "pointer" }}
                onClick={(state) => {
                  const id = state?.activePayload?.[0]?.payload?.id as
                    | string
                    | undefined;
                  if (id) onInspectTestById(id);
                }}
              >
                <defs>
                  <linearGradient id="rollingGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--main-color)"
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--main-color)"
                      stopOpacity={0.0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--sub-color)"
                  strokeOpacity={0.12}
                  vertical={false}
                />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  yAxisId="wpm"
                  tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  domain={[
                    (dataMin: number) => Math.max(0, Math.floor(dataMin - 10)),
                    (dataMax: number) => Math.ceil(dataMax + 8),
                  ]}
                />
                {showAcc && (
                  <YAxis
                    yAxisId="acc"
                    orientation="right"
                    domain={[80, 100]}
                    tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                )}
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelFormatter={(_label, payload) => {
                    const p = payload?.[0]?.payload;
                    return p ? `${p.fullDate} (${p.modeLabel})` : "";
                  }}
                />
                <Line
                  yAxisId="wpm"
                  type="monotone"
                  dataKey="wpm"
                  name="Test WPM"
                  stroke="var(--sub-color)"
                  strokeOpacity={0.42}
                  strokeWidth={1.25}
                  dot={{ r: 2, fill: "var(--sub-color)", fillOpacity: 0.48 }}
                  activeDot={{ r: 4, fill: "var(--main-color)" }}
                />
                {showRaw && (
                  <Line
                    yAxisId="wpm"
                    type="monotone"
                    dataKey="rawWpm"
                    name="Raw WPM"
                    stroke="var(--text-color)"
                    strokeOpacity={0.35}
                    strokeDasharray="4 4"
                    strokeWidth={1.25}
                    dot={false}
                  />
                )}
                <Area
                  yAxisId="wpm"
                  type="monotone"
                  dataKey="rollingWpm"
                  name="10-Test Avg"
                  stroke="var(--main-color)"
                  strokeWidth={2.5}
                  fill="url(#rollingGrad)"
                  dot={false}
                />
                {showPbLine && (
                  <Line
                    yAxisId="wpm"
                    type="stepAfter"
                    dataKey="pbSoFar"
                    name="PB Ceiling"
                    stroke="var(--main-color)"
                    strokeOpacity={0.55}
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                    dot={false}
                  />
                )}
                {showAcc && (
                  <Line
                    yAxisId="acc"
                    type="monotone"
                    dataKey="rollingAcc"
                    name="Accuracy Avg (%)"
                    stroke="var(--text-color)"
                    strokeOpacity={0.72}
                    strokeWidth={1.5}
                    dot={false}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* WPM Distribution Histogram + Accuracy vs WPM Scatter */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="surface-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-main" />
            <div>
              <h2 className="text-base font-semibold">WPM Distribution</h2>
              <p className="text-xs text-sub">
                Where most of your runs land (5 WPM buckets)
              </p>
            </div>
          </div>

          <div className="h-[240px] w-full">
            {histogram.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-sub">
                No tests available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={histogram}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--sub-color)"
                    strokeOpacity={0.12}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="rangeLabel"
                    tick={{ fill: "var(--sub-color)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={10}
                  />
                  <YAxis
                    tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value: unknown, _name: unknown, item: { payload?: { pct?: number } }) => [
                      `${value} tests (${item?.payload?.pct ?? 0}%)`,
                      "Runs",
                    ]}
                  />
                  <Bar dataKey="count" radius={[10, 10, 4, 4]} maxBarSize={36}>
                    {histogram.map((bin, idx) => (
                      <Cell
                        key={idx}
                        fill="var(--main-color)"
                        fillOpacity={bin.isPeak ? 0.95 : 0.42}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="surface-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Crosshair className="w-4 h-4 text-main" />
            <div>
              <h2 className="text-base font-semibold">Accuracy vs. Speed</h2>
              <p className="text-xs text-sub">
                Find your accuracy sweet spot — highlighted dots are PBs
              </p>
            </div>
          </div>

          <div className="h-[240px] w-full">
            {scatter.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-sub">
                No tests available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart
                  margin={{ top: 10, right: 12, left: -14, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--sub-color)"
                    strokeOpacity={0.12}
                  />
                  <XAxis
                    type="number"
                    dataKey="acc"
                    name="Accuracy"
                    unit="%"
                    domain={["dataMin - 1", 100]}
                    tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="number"
                    dataKey="wpm"
                    name="WPM"
                    domain={["dataMin - 6", "dataMax + 6"]}
                    tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ZAxis range={[36, 70]} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as {
                        wpm: number;
                        acc: number;
                        modeLabel: string;
                        dateLabel: string;
                        isPb: boolean;
                      };
                      return (
                        <div
                          className="px-3 py-2 rounded-2xl border text-xs font-mono-num"
                          style={TOOLTIP_STYLE}
                        >
                          <div className="font-semibold text-main">
                            {pt.wpm} WPM · {pt.acc}% acc
                          </div>
                          <div className="text-sub">
                            {pt.modeLabel} · {pt.dateLabel}
                            {pt.isPb ? " · PB" : ""}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Scatter
                    data={scatter.filter((p) => !p.isPb)}
                    fill="var(--sub-color)"
                    fillOpacity={0.55}
                    style={{ cursor: "pointer" }}
                    onClick={(point: { id?: string }) => {
                      if (point?.id) onInspectTestById(point.id);
                    }}
                  />
                  <Scatter
                    data={scatter.filter((p) => p.isPb)}
                    fill="var(--main-color)"
                    fillOpacity={0.95}
                    style={{ cursor: "pointer" }}
                    onClick={(point: { id?: string }) => {
                      if (point?.id) onInspectTestById(point.id);
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Stamina & Drop-off Analysis */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-main" />
            <div>
              <h2 className="text-base font-semibold">
                Stamina & Pace Drop-off
              </h2>
              <p className="text-xs text-sub">
                How well you hold your speed across longer test lengths
              </p>
            </div>
          </div>

          <div
            className="inline-flex p-1 rounded-full"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--bg-color) 65%, transparent)",
            }}
          >
            {(
              [
                { id: "time", label: "Time (15s→120s)" },
                { id: "words", label: "Words (10w→100w)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStaminaKind(opt.id)}
                className="px-3.5 py-1 rounded-full text-xs font-mono-num transition-colors"
                style={{
                  backgroundColor:
                    staminaKind === opt.id ? "var(--main-color)" : "transparent",
                  color:
                    staminaKind === opt.id
                      ? "var(--bg-color)"
                      : "var(--sub-color)",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {stamina.points.length === 0 ? (
          <div className="py-10 text-center text-sm text-sub">
            No {staminaKind} tests recorded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
            <div className="h-[220px] lg:col-span-2">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={stamina.points}
                  margin={{ top: 10, right: 12, left: -14, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--sub-color)"
                    strokeOpacity={0.12}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--sub-color)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    domain={[
                      0,
                      (dataMax: number) => Math.ceil(dataMax + 12),
                    ]}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value: unknown, name: unknown) => [
                      name === "Retention"
                        ? `${value}%`
                        : `${value} wpm`,
                      String(name),
                    ]}
                  />
                  <Bar
                    dataKey="avgWpm"
                    name="Avg WPM"
                    fill="var(--main-color)"
                    fillOpacity={0.38}
                    radius={[12, 12, 4, 4]}
                    maxBarSize={44}
                  />
                  <Line
                    type="monotone"
                    dataKey="bestWpm"
                    name="Best WPM"
                    stroke="var(--main-color)"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "var(--main-color)" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3">
              <div
                className="rounded-2xl p-4 space-y-1.5"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--bg-color) 55%, transparent)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-sub">Speed retention</span>
                  <span
                    className="text-[11px] font-mono-num px-2.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--main-color) 16%, transparent)",
                      color: "var(--main-color)",
                    }}
                  >
                    {stamina.verdict}
                  </span>
                </div>

                {stamina.staminaScore !== null ? (
                  <>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-mono-num font-bold text-main">
                        {stamina.staminaScore}%
                      </span>
                      <span className="text-xs font-mono-num text-sub">
                        {stamina.dropOffWpm !== null && stamina.dropOffWpm > 0
                          ? `+${stamina.dropOffWpm}`
                          : stamina.dropOffWpm}{" "}
                        wpm ({stamina.shortestLabel} → {stamina.longestLabel})
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-sub pt-1">
                    Complete tests in at least two {staminaKind} lengths to see
                    your pace retention.
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                {stamina.points.map((pt) => (
                  <div
                    key={pt.label}
                    className="flex items-center justify-between px-3.5 py-2 rounded-2xl text-xs font-mono-num"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--bg-color) 45%, transparent)",
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-semibold w-9">{pt.label}</span>
                      <span className="text-sub">
                        {pt.avgWpm} avg · {pt.avgAcc}% acc
                      </span>
                    </div>
                    <span className="text-main font-semibold">
                      {pt.retentionPct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Mode & Language Comparison */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-main" />
            <div>
              <h2 className="text-base font-semibold">
                Mode & Language Comparison
              </h2>
              <p className="text-xs text-sub">
                Compare average vs. peak speed side by side
              </p>
            </div>
          </div>

          <div
            className="inline-flex p-1 rounded-full"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--bg-color) 65%, transparent)",
            }}
          >
            {(["mode", "language"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCompareBy(tab)}
                className="px-3.5 py-1 rounded-full text-xs font-mono-num transition-colors capitalize"
                style={{
                  backgroundColor:
                    compareBy === tab ? "var(--main-color)" : "transparent",
                  color:
                    compareBy === tab ? "var(--bg-color)" : "var(--sub-color)",
                }}
              >
                {tab}s
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
          <div className="h-[220px] lg:col-span-2">
            {comparison.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-sub">
                Not enough data to compare.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={comparison}
                  margin={{ top: 8, right: 8, left: -14, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--sub-color)"
                    strokeOpacity={0.12}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="avgWpm"
                    name="Avg WPM"
                    fill="var(--sub-color)"
                    fillOpacity={0.55}
                    radius={[10, 10, 4, 4]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="bestWpm"
                    name="Best WPM"
                    fill="var(--main-color)"
                    fillOpacity={0.9}
                    radius={[10, 10, 4, 4]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {comparison.map((c) => (
              <div
                key={c.label}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--bg-color) 55%, transparent)",
                }}
              >
                <div>
                  <div className="font-mono-num font-semibold">{c.label}</div>
                  <div className="text-sub">
                    {c.tests} tests · {c.avgAcc}% acc
                  </div>
                </div>
                <div className="text-right font-mono-num">
                  <div className="text-main font-semibold">{c.bestWpm} pb</div>
                  <div className="text-sub">{c.avgWpm} avg</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Weekly Learning Curve + PB Milestones */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="surface-card rounded-3xl p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-main" />
            <div>
              <h2 className="text-base font-semibold">Weekly Learning Curve</h2>
              <p className="text-xs text-sub">
                Weekly average vs. peak WPM · click any week to inspect its peak
                run
              </p>
            </div>
          </div>

          <div className="h-[240px] w-full">
            {learning.weeklyBuckets.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-sub">
                Not enough data for weekly curve yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={learning.weeklyBuckets}
                  margin={{ top: 8, right: 8, left: -14, bottom: 0 }}
                  style={{ cursor: "pointer" }}
                  onClick={(state) => {
                    const peakId = state?.activePayload?.[0]?.payload
                      ?.peakId as string | undefined;
                    if (peakId) onInspectTestById(peakId);
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--sub-color)"
                    strokeOpacity={0.12}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="weekLabel"
                    tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "var(--sub-color)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    domain={[
                      0,
                      (dataMax: number) => Math.ceil(dataMax + 10),
                    ]}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="avgWpm"
                    name="Weekly Avg WPM"
                    fill="var(--main-color)"
                    fillOpacity={0.34}
                    radius={[10, 10, 4, 4]}
                    maxBarSize={32}
                  />
                  <Line
                    type="monotone"
                    dataKey="maxWpm"
                    name="Weekly Peak WPM"
                    stroke="var(--main-color)"
                    strokeWidth={2.4}
                    dot={{ r: 3.5, fill: "var(--main-color)" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="surface-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-main" />
            <div>
              <h2 className="text-base font-semibold">PB Milestones</h2>
              <p className="text-xs text-sub">
                Every time you broke your ceiling
              </p>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
            {learning.pbMilestones.length === 0 ? (
              <p className="text-sm text-sub">No milestones recorded yet.</p>
            ) : (
              learning.pbMilestones.map((m, idx) => (
                <button
                  key={`${m.timestamp}-${idx}`}
                  type="button"
                  onClick={() => onInspectTestById(m.id)}
                  className="w-full flex items-center justify-between py-2.5 px-3.5 rounded-2xl text-left border border-transparent hover:border-[color:var(--main-color)] transition-all active:scale-[0.98]"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--bg-color) 55%, transparent)",
                  }}
                >
                  <div>
                    <div className="text-sm font-mono-num font-semibold text-main">
                      {m.wpm} WPM
                      {m.gain > 0 && (
                        <span className="text-xs font-normal text-sub ml-1.5">
                          +{m.gain}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-sub">
                      {m.modeLabel} · {m.acc}% acc
                    </div>
                  </div>
                  <div className="text-xs font-mono-num text-sub">
                    {m.dateLabel}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
