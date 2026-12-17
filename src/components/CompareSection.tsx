"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Clock,
  Flame,
  Search,
  Trophy,
  Users,
  X,
} from "lucide-react";
import type { MonkeyTypeProfile, MonkeyTypeResult } from "@/types/mtdb";
import type { OverviewKpis } from "@/lib/analytics";

interface FriendPb {
  wpm: number;
  acc: number;
  raw: number;
}

interface FriendProfileResponse {
  name: string;
  addedAt: number | null;
  completedTests: number;
  timeTyping: number;
  streak: number;
  maxStreak: number;
  bestWpm: number;
  timePbs: Record<string, FriendPb | null>;
  wordsPbs: Record<string, FriendPb | null>;
}

interface CompareSectionProps {
  profile: MonkeyTypeProfile | null;
  kpis: OverviewKpis;
  results: MonkeyTypeResult[];
  recentUsers: string[];
  onSaveRecentUser: (username: string) => void;
  onRemoveRecentUser: (username: string) => void;
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

export function CompareSection({
  profile,
  kpis,
  results,
  recentUsers,
  onSaveRecentUser,
  onRemoveRecentUser,
}: CompareSectionProps) {
  const [usernameInput, setUsernameInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [friend, setFriend] = useState<FriendProfileResponse | null>(null);

  // Compute user's own best WPM per standard Time & Words bucket
  const myPbs = useMemo(() => {
    const time: Record<string, FriendPb | null> = {
      "15": null,
      "30": null,
      "60": null,
      "120": null,
    };
    const words: Record<string, FriendPb | null> = {
      "10": null,
      "25": null,
      "50": null,
      "100": null,
    };

    for (const r of results) {
      const m2 = String(r.mode2);
      if (r.mode === "time" && m2 in time) {
        const cur = time[m2];
        if (!cur || r.wpm > cur.wpm) {
          time[m2] = {
            wpm: Math.round(r.wpm * 10) / 10,
            acc: Math.round(r.acc * 10) / 10,
            raw: Math.round(r.rawWpm * 10) / 10,
          };
        }
      } else if (r.mode === "words" && m2 in words) {
        const cur = words[m2];
        if (!cur || r.wpm > cur.wpm) {
          words[m2] = {
            wpm: Math.round(r.wpm * 10) / 10,
            acc: Math.round(r.acc * 10) / 10,
            raw: Math.round(r.rawWpm * 10) / 10,
          };
        }
      }
    }
    return { time, words };
  }, [results]);

  const fetchFriend = async (targetName: string) => {
    const clean = targetName.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/compare/${encodeURIComponent(clean)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load MonkeyType profile.");
        return;
      }
      setFriend(data as FriendProfileResponse);
      setUsernameInput(data.name || clean);
      onSaveRecentUser(data.name || clean);
    } catch {
      setError("Network error while fetching MonkeyType profile.");
    } finally {
      setLoading(false);
    }
  };

  const renderPbComparisonRow = (
    label: string,
    mine: FriendPb | null,
    theirs: FriendPb | null
  ) => {
    const myWpm = mine?.wpm ?? 0;
    const theirWpm = theirs?.wpm ?? 0;
    const maxWpm = Math.max(myWpm, theirWpm, 1);
    const myPct = Math.round((myWpm / maxWpm) * 100);
    const theirPct = Math.round((theirWpm / maxWpm) * 100);
    const delta =
      mine && theirs ? Math.round((myWpm - theirWpm) * 10) / 10 : null;

    return (
      <div
        key={label}
        className="rounded-2xl p-4 space-y-2.5"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--bg-color) 55%, transparent)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono-num font-semibold">{label}</span>
          {delta !== null && (
            <span
              className="text-[11px] font-mono-num px-2 py-0.5 rounded-full"
              style={{
                backgroundColor:
                  delta >= 0
                    ? "color-mix(in srgb, var(--main-color) 16%, transparent)"
                    : "color-mix(in srgb, var(--error-color) 14%, transparent)",
                color: delta >= 0 ? "var(--main-color)" : "var(--error-color)",
              }}
            >
              {delta >= 0 ? "+" : ""}
              {delta} wpm
            </span>
          )}
        </div>

        {/* You */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-mono-num">
            <span className="text-sub">You</span>
            <span className={mine ? "text-main font-semibold" : "text-sub"}>
              {mine ? `${mine.wpm} wpm · ${mine.acc}%` : "—"}
            </span>
          </div>
          <div
            className="h-1.5 w-full rounded-full overflow-hidden"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--sub-color) 16%, transparent)",
            }}
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${myPct}%` }}
              transition={{ type: "spring", stiffness: 180, damping: 26 }}
              className="h-full rounded-full"
              style={{ backgroundColor: "var(--main-color)" }}
            />
          </div>
        </div>

        {/* Friend */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-mono-num">
            <span className="text-sub truncate max-w-[140px]">
              {friend?.name}
            </span>
            <span className={theirs ? "font-semibold" : "text-sub"}>
              {theirs ? `${theirs.wpm} wpm · ${theirs.acc}%` : "—"}
            </span>
          </div>
          <div
            className="h-1.5 w-full rounded-full overflow-hidden"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--sub-color) 16%, transparent)",
            }}
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${theirPct}%` }}
              transition={{ type: "spring", stiffness: 180, damping: 26 }}
              className="h-full rounded-full"
              style={{
                backgroundColor: "var(--text-color)",
                opacity: 0.65,
              }}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-main" />
          <div>
            <h2 className="text-base font-semibold">
              Compare with a MonkeyType Friend
            </h2>
            <p className="text-xs text-sub">
              Enter any public MonkeyType username — no ApeKey needed for them
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchFriend(usernameInput);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-sub absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Enter public MonkeyType username (e.g. miodec)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full text-sm font-mono-num border outline-none"
              style={{
                backgroundColor: "var(--bg-color)",
                color: "var(--text-color)",
              }}
            />
          </div>
          <button
            type="submit"
            disabled={loading || !usernameInput.trim()}
            className="px-6 py-2.5 rounded-full text-sm font-semibold bg-main transition-all active:scale-95 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Compare"}
          </button>
        </form>

        {/* Recent / Quick Try Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-sub">
            {recentUsers.length > 0 ? "Recent:" : "Quick try:"}
          </span>
          {(recentUsers.length > 0 ? recentUsers : ["miodec"]).map((u) => (
            <div
              key={u}
              className="inline-flex items-center rounded-full border hover:border-[color:var(--main-color)] transition-all overflow-hidden"
              style={{ backgroundColor: "var(--bg-color)" }}
            >
              <button
                type="button"
                onClick={() => void fetchFriend(u)}
                className="pl-3.5 pr-2.5 py-1 text-xs font-mono-num hover:text-main transition-colors"
              >
                {u}
              </button>
              {recentUsers.includes(u) && (
                <button
                  type="button"
                  onClick={() => onRemoveRecentUser(u)}
                  className="pr-2.5 pl-0.5 py-1 text-sub hover:text-err transition-colors"
                  aria-label={`Remove ${u}`}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        {error && (
          <div
            className="px-4 py-2.5 rounded-2xl text-xs font-mono-num"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--error-color) 14%, transparent)",
              color: "var(--error-color)",
            }}
          >
            {error}
          </div>
        )}
      </section>

      {/* Head-to-Head Results */}
      {friend && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-sub">
                <span>Best WPM</span>
                <Trophy className="w-3.5 h-3.5 text-main" />
              </div>
              <div className="flex items-baseline justify-between font-mono-num">
                <div>
                  <div className="text-2xl font-bold text-main">
                    {kpis.bestWpm}
                  </div>
                  <div className="text-[11px] text-sub">
                    {profile?.name || "You"}
                  </div>
                </div>
                <span className="text-xs text-sub">vs</span>
                <div className="text-right">
                  <div className="text-2xl font-bold">{friend.bestWpm}</div>
                  <div className="text-[11px] text-sub truncate max-w-[100px]">
                    {friend.name}
                  </div>
                </div>
              </div>
            </div>

            <div className="surface-card rounded-3xl p-5 space-y-2">
              <div className="text-xs text-sub">Completed tests</div>
              <div className="flex items-baseline justify-between font-mono-num">
                <div>
                  <div className="text-2xl font-bold text-main">
                    {kpis.totalTests.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-sub">You</div>
                </div>
                <span className="text-xs text-sub">vs</span>
                <div className="text-right">
                  <div className="text-2xl font-bold">
                    {friend.completedTests.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-sub truncate max-w-[100px]">
                    {friend.name}
                  </div>
                </div>
              </div>
            </div>

            <div className="surface-card rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-sub">
                <span>Time typing</span>
                <Clock className="w-3.5 h-3.5 text-main" />
              </div>
              <div className="flex items-baseline justify-between font-mono-num">
                <div>
                  <div className="text-2xl font-bold text-main">
                    {formatDuration(kpis.totalTimeSeconds)}
                  </div>
                  <div className="text-[11px] text-sub">You</div>
                </div>
                <span className="text-xs text-sub">vs</span>
                <div className="text-right">
                  <div className="text-2xl font-bold">
                    {formatDuration(friend.timeTyping)}
                  </div>
                  <div className="text-[11px] text-sub truncate max-w-[100px]">
                    {friend.name}
                  </div>
                </div>
              </div>
            </div>

            <div className="surface-card rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-sub">
                <span>Streak</span>
                <Flame className="w-3.5 h-3.5 text-main" />
              </div>
              <div className="flex items-baseline justify-between font-mono-num">
                <div>
                  <div className="text-2xl font-bold text-main">
                    {kpis.currentStreakDays}d
                  </div>
                  <div className="text-[11px] text-sub">You</div>
                </div>
                <span className="text-xs text-sub">vs</span>
                <div className="text-right">
                  <div className="text-2xl font-bold">{friend.streak}d</div>
                  <div className="text-[11px] text-sub">
                    max {friend.maxStreak}d
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="surface-card rounded-3xl p-6 space-y-4">
              <h3 className="text-sm font-semibold">Time Modes</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(["15", "30", "60", "120"] as const).map((sec) =>
                  renderPbComparisonRow(
                    `${sec}s`,
                    myPbs.time[sec],
                    friend.timePbs[sec]
                  )
                )}
              </div>
            </div>

            <div className="surface-card rounded-3xl p-6 space-y-4">
              <h3 className="text-sm font-semibold">Word Modes</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(["10", "25", "50", "100"] as const).map((cnt) =>
                  renderPbComparisonRow(
                    `${cnt} words`,
                    myPbs.words[cnt],
                    friend.wordsPbs[cnt]
                  )
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
