"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Award, CheckCircle2, Lock, Pencil, Plus, Target, Trash2 } from "lucide-react";
import type { GoalProgress } from "@/lib/analytics";
import type { AchievementBadge } from "@/lib/achievements";
import type { PersonalGoal } from "@/types/mtdb";
import type { ConfirmDialogRequest } from "@/components/ConfirmModal";

interface GoalsSectionProps {
  goalProgress: GoalProgress[];
  achievements: AchievementBadge[];
  onAddGoal: (goal: Omit<PersonalGoal, "id" | "createdAt">) => Promise<void>;
  onUpdateGoal: (
    id: string,
    patch: Omit<PersonalGoal, "id" | "createdAt">
  ) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onRequestConfirm: (req: ConfirmDialogRequest) => void;
}

export function GoalsSection({
  goalProgress,
  achievements,
  onAddGoal,
  onUpdateGoal,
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

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMode, setEditMode] = useState("time");
  const [editMode2, setEditMode2] = useState("60");
  const [editTargetWpm, setEditTargetWpm] = useState("");
  const [editTargetAcc, setEditTargetAcc] = useState("");

  const startEditing = (goal: PersonalGoal) => {
    setEditingId(goal.id);
    setEditTitle(goal.title);
    setEditMode(goal.mode);
    setEditMode2(goal.mode2);
    setEditTargetWpm(String(goal.targetWpm));
    setEditTargetAcc(goal.targetAcc ? String(goal.targetAcc) : "");
  };

  const handleSaveEdit = async (e: React.FormEvent, goal: PersonalGoal) => {
    e.preventDefault();
    const wpm = Number(editTargetWpm);
    if (!editTitle.trim() || !wpm || wpm <= 0) return;
    await onUpdateGoal(goal.id, {
      title: editTitle.trim(),
      mode: editMode,
      mode2: editMode2,
      language: goal.language ?? "all",
      targetWpm: wpm,
      targetAcc: editTargetAcc ? Number(editTargetAcc) : undefined,
    });
    setEditingId(null);
  };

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
          goalProgress.map((item) => {
            const isEditing = editingId === item.goal.id;
            return (
              <div
                key={item.goal.id}
                className="surface-card rounded-3xl p-6 space-y-4"
              >
                {isEditing ? (
                  <form
                    onSubmit={(e) => handleSaveEdit(e, item.goal)}
                    className="space-y-3"
                  >
                    <div>
                      <label className="block text-xs text-sub mb-1">
                        Goal title
                      </label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        required
                        className="w-full px-4 py-2 rounded-full text-sm border outline-none"
                        style={{
                          backgroundColor: "var(--bg-color)",
                          color: "var(--text-color)",
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-xs text-sub mb-1">
                          Mode
                        </label>
                        <select
                          value={`${editMode}:${editMode2}`}
                          onChange={(e) => {
                            const [m, m2] = e.target.value.split(":");
                            setEditMode(m);
                            setEditMode2(m2);
                          }}
                          className="w-full px-3 py-2 rounded-full text-xs font-mono-num border outline-none"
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
                        <label className="block text-xs text-sub mb-1">
                          Target WPM
                        </label>
                        <input
                          type="number"
                          min={20}
                          max={350}
                          value={editTargetWpm}
                          onChange={(e) => setEditTargetWpm(e.target.value)}
                          required
                          className="w-full px-3.5 py-2 rounded-full text-xs font-mono-num border outline-none"
                          style={{
                            backgroundColor: "var(--bg-color)",
                            color: "var(--text-color)",
                          }}
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-sub mb-1">
                          Min Acc (%)
                        </label>
                        <input
                          type="number"
                          min={50}
                          max={100}
                          value={editTargetAcc}
                          onChange={(e) => setEditTargetAcc(e.target.value)}
                          placeholder="Optional"
                          className="w-full px-3.5 py-2 rounded-full text-xs font-mono-num border outline-none"
                          style={{
                            backgroundColor: "var(--bg-color)",
                            color: "var(--text-color)",
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-4 py-1.5 rounded-full text-xs text-sub hover:text-[color:var(--text-color)] transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-full text-xs font-semibold bg-main transition-all active:scale-95"
                      >
                        Save changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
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

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditing(item.goal)}
                          className="p-2 rounded-full text-sub hover:text-main hover:bg-white/[0.06] transition-all active:scale-90"
                          title="Edit goal"
                          aria-label="Edit goal"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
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
                          title="Delete goal"
                          aria-label="Delete goal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
                          transition={{
                            type: "spring",
                            stiffness: 150,
                            damping: 24,
                          }}
                          className="h-full rounded-full"
                          style={{
                            backgroundColor: "var(--main-color)",
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-xs text-sub">
                        <span>Recent 10 avg: {item.recentAvgWpm} WPM</span>
                        <span className="font-mono-num">
                          {item.progressPct}%
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </section>

      {/* Achievements & Milestone Badges (#5) */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-main" />
            <div>
              <h2 className="text-base font-semibold">
                Achievements & Milestones
              </h2>
              <p className="text-xs text-sub">
                Unlocked automatically from your typing history
              </p>
            </div>
          </div>
          <span
            className="text-xs font-mono-num px-3 py-1 rounded-full"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--main-color) 16%, transparent)",
              color: "var(--main-color)",
            }}
          >
            {achievements.filter((a) => a.unlocked).length} /{" "}
            {achievements.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {achievements.map((badge) => (
            <div
              key={badge.id}
              className="rounded-2xl p-4 border flex items-start justify-between gap-3 transition-all"
              style={{
                backgroundColor: badge.unlocked
                  ? "color-mix(in srgb, var(--main-color) 10%, var(--bg-color))"
                  : "color-mix(in srgb, var(--bg-color) 52%, transparent)",
                borderColor: badge.unlocked
                  ? "color-mix(in srgb, var(--main-color) 38%, transparent)"
                  : undefined,
                opacity: badge.unlocked ? 1 : 0.62,
              }}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  {badge.unlocked ? (
                    <Award className="w-3.5 h-3.5 text-main shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-sub shrink-0" />
                  )}
                  <h3
                    className={`text-sm font-semibold truncate ${
                      badge.unlocked ? "text-main" : ""
                    }`}
                  >
                    {badge.title}
                  </h3>
                </div>
                <p className="text-xs text-sub leading-relaxed">
                  {badge.description}
                </p>
              </div>
              <span
                className="text-[11px] font-mono-num px-2 py-0.5 rounded-full shrink-0"
                style={{
                  backgroundColor: badge.unlocked
                    ? "color-mix(in srgb, var(--main-color) 18%, transparent)"
                    : "var(--sub-alt-color)",
                  color: badge.unlocked
                    ? "var(--main-color)"
                    : "var(--sub-color)",
                }}
              >
                {badge.progressText}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
