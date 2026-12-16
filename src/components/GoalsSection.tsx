"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Plus, Target, Trash2 } from "lucide-react";
import type { GoalProgress } from "@/lib/analytics";
import type { PersonalGoal } from "@/types/mtdb";
import type { ConfirmDialogRequest } from "@/components/ConfirmModal";

interface GoalsSectionProps {
  goalProgress: GoalProgress[];
  onAddGoal: (goal: Omit<PersonalGoal, "id" | "createdAt">) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onRequestConfirm: (req: ConfirmDialogRequest) => void;
}

export function GoalsSection({
  goalProgress,
  onAddGoal,
  onDeleteGoal,
  onRequestConfirm,
}: GoalsSectionProps) {
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState("time");
  const [mode2, setMode2] = useState("60");
  const [language, setLanguage] = useState("all");
  const [targetWpm, setTargetWpm] = useState("120");
  const [targetAcc, setTargetAcc] = useState("96");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const wpm = Number(targetWpm);
    if (!title.trim() || !wpm || wpm <= 0) return;

    setSaving(true);
    try {
      await onAddGoal({
        title: title.trim(),
        mode,
        mode2,
        language,
        targetWpm: wpm,
        targetAcc: targetAcc ? Number(targetAcc) : undefined,
      });
      setTitle("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Goal Form */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-main" />
          <h2 className="text-base font-semibold">Set a New Typing Goal</h2>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs text-sub mb-1">Goal title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Hit 120 WPM on 60s"
              required
              className="w-full px-4 py-2 rounded-full text-sm border outline-none"
              style={{
                backgroundColor: "var(--bg-color)",
                color: "var(--text-color)",
              }}
            />
          </div>

          <div>
            <label className="block text-xs text-sub mb-1">Mode</label>
            <select
              value={`${mode}:${mode2}`}
              onChange={(e) => {
                const [m, m2] = e.target.value.split(":");
                setMode(m);
                setMode2(m2);
              }}
              className="w-full px-4 py-2 rounded-full text-sm font-mono-num border outline-none"
              style={{
                backgroundColor: "var(--bg-color)",
                color: "var(--text-color)",
              }}
            >
              <option value="time:15">time 15s</option>
              <option value="time:30">time 30s</option>
              <option value="time:60">time 60s</option>
              <option value="time:120">time 120s</option>
              <option value="words:10">words 10</option>
              <option value="words:25">words 25</option>
              <option value="words:50">words 50</option>
              <option value="words:100">words 100</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-sub mb-1">Target WPM</label>
            <input
              type="number"
              min={20}
              max={350}
              value={targetWpm}
              onChange={(e) => setTargetWpm(e.target.value)}
              required
              className="w-full px-4 py-2 rounded-full text-sm font-mono-num border outline-none"
              style={{
                backgroundColor: "var(--bg-color)",
                color: "var(--text-color)",
              }}
            />
          </div>

          <div>
            <label className="block text-xs text-sub mb-1">Min Acc (%)</label>
            <input
              type="number"
              min={50}
              max={100}
              value={targetAcc}
              onChange={(e) => setTargetAcc(e.target.value)}
              placeholder="Optional"
              className="w-full px-4 py-2 rounded-full text-sm font-mono-num border outline-none"
              style={{
                backgroundColor: "var(--bg-color)",
                color: "var(--text-color)",
              }}
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2 px-5 rounded-full text-sm font-semibold bg-main transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Adding..." : "Add goal"}
            </button>
          </div>
        </form>
      </section>

      {/* Goals Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {goalProgress.length === 0 ? (
          <div className="surface-card rounded-3xl p-8 text-center text-sm text-sub md:col-span-2">
            No personal goals set yet. Add your first WPM target above.
          </div>
        ) : (
          goalProgress.map((item) => (
            <div
              key={item.goal.id}
              className="surface-card rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {item.achieved ? (
                      <CheckCircle2 className="w-4 h-4 text-main" />
                    ) : (
                      <Target className="w-4 h-4 text-sub" />
                    )}
                    <h3 className="text-base font-semibold">
                      {item.goal.title}
                    </h3>
                  </div>
                  <div className="text-xs font-mono-num text-sub mt-1">
                    {item.goal.mode} {item.goal.mode2}
                    {item.goal.targetAcc
                      ? ` · ≥${item.goal.targetAcc}% acc`
                      : ""}
                    {` · ${item.matchingTests} matching tests`}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onRequestConfirm({
                      title: `Delete goal "${item.goal.title}"?`,
                      description:
                        "This removes the goal from your local tracker. Your synced MonkeyType tests stay untouched.",
                      confirmLabel: "Delete goal",
                      onConfirm: () => onDeleteGoal(item.goal.id),
                    })
                  }
                  className="p-2 rounded-full text-sub hover:text-err hover:bg-white/[0.06] transition-all active:scale-90"
                  aria-label="Delete goal"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <div className="font-mono-num">
                    <span className="text-2xl font-bold text-main">
                      {item.currentBestWpm}
                    </span>
                    <span className="text-sm text-sub">
                      {" "}
                      / {item.goal.targetWpm} WPM
                    </span>
                  </div>
                  <span className="text-xs font-mono-num text-sub">
                    {item.achieved
                      ? "Goal achieved"
                      : `${item.remainingWpm} WPM left`}
                  </span>
                </div>

                <div
                  className="h-2 w-full rounded-full overflow-hidden"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--sub-color) 20%, transparent)",
                  }}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.progressPct}%` }}
                    transition={{ type: "spring", stiffness: 150, damping: 24 }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: "var(--main-color)",
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-sub">
                  <span>Recent 10 avg: {item.recentAvgWpm} WPM</span>
                  <span className="font-mono-num">{item.progressPct}%</span>
                </div>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
