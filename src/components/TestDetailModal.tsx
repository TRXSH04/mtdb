"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2, Trophy, X } from "lucide-react";
import type { MonkeyTypeResult } from "@/types/mtdb";
import { getModeLabel } from "@/lib/analytics";

interface TestDetailModalProps {
  test: MonkeyTypeResult | null;
  modeAvgWpm: number;
  onClose: () => void;
  onRequestDelete: (test: MonkeyTypeResult) => void;
}

export function TestDetailModal({
  test,
  modeAvgWpm,
  onClose,
  onRequestDelete,
}: TestDetailModalProps) {
  useEffect(() => {
    if (!test) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [test, onClose]);

  if (typeof document === "undefined") return null;

  const delta = test ? Math.round((test.wpm - modeAvgWpm) * 10) / 10 : 0;

  return createPortal(
    <AnimatePresence>
      {test && (
        <motion.div
          key="global-detail-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[65] flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.58)" }}
          onClick={onClose}
        >
          <motion.div
            key="global-detail-card"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="surface-elevated w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div className="flex items-center gap-2">
                {test.isPb && <Trophy className="w-4 h-4 text-main" />}
                <h3 className="text-base font-semibold font-mono-num">
                  {getModeLabel(test)} · {test.language}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full text-sub hover:text-[color:var(--text-color)] hover:bg-white/[0.06] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Main metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div
                  className="rounded-2xl p-3.5"
                  style={{ backgroundColor: "var(--bg-color)" }}
                >
                  <div className="text-[11px] text-sub">WPM</div>
                  <div className="text-2xl font-mono-num font-bold text-main mt-0.5">
                    {Math.round(test.wpm * 10) / 10}
                  </div>
                </div>
                <div
                  className="rounded-2xl p-3.5"
                  style={{ backgroundColor: "var(--bg-color)" }}
                >
                  <div className="text-[11px] text-sub">Raw</div>
                  <div className="text-2xl font-mono-num font-bold mt-0.5">
                    {Math.round(test.rawWpm * 10) / 10}
                  </div>
                </div>
                <div
                  className="rounded-2xl p-3.5"
                  style={{ backgroundColor: "var(--bg-color)" }}
                >
                  <div className="text-[11px] text-sub">Accuracy</div>
                  <div className="text-2xl font-mono-num font-bold mt-0.5">
                    {Math.round(test.acc * 10) / 10}%
                  </div>
                </div>
                <div
                  className="rounded-2xl p-3.5"
                  style={{ backgroundColor: "var(--bg-color)" }}
                >
                  <div className="text-[11px] text-sub">Consistency</div>
                  <div className="text-2xl font-mono-num font-bold mt-0.5">
                    {test.consistency > 0
                      ? `${Math.round(test.consistency * 10) / 10}%`
                      : "—"}
                  </div>
                </div>
              </div>

              {/* Mode Comparison Pill */}
              <div
                className="rounded-2xl px-4 py-3 flex items-center justify-between text-xs"
                style={{ backgroundColor: "var(--bg-color)" }}
              >
                <span className="text-sub">
                  Compared to your {getModeLabel(test)} average (
                  {Math.round(modeAvgWpm * 10) / 10} wpm)
                </span>
                <span
                  className="font-mono-num font-semibold"
                  style={{
                    color:
                      delta >= 0 ? "var(--main-color)" : "var(--error-color)",
                  }}
                >
                  {delta >= 0 ? "+" : ""}
                  {delta} wpm
                </span>
              </div>

              {/* Metadata & Char Stats */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <div className="text-sub">Date</div>
                  <div className="font-mono-num">
                    {new Date(test.timestamp).toLocaleString()}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sub">Duration & Restarts</div>
                  <div className="font-mono-num">
                    {test.testDuration ? `${Math.round(test.testDuration)}s` : "—"}{" "}
                    · {test.restartCount ?? 0} restart(s)
                  </div>
                </div>
                {test.charStats && (
                  <div className="col-span-2 space-y-1 pt-1">
                    <div className="text-sub">
                      Characters (correct / incorrect / extra / missed)
                    </div>
                    <div className="font-mono-num text-sm">
                      <span className="text-main">{test.charStats[0]}</span> /{" "}
                      <span className="text-err">{test.charStats[1]}</span> /{" "}
                      <span className="text-sub">{test.charStats[2]}</span> /{" "}
                      <span className="text-sub">{test.charStats[3]}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t">
                <button
                  type="button"
                  onClick={() => onRequestDelete(test)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-err transition-all active:scale-95"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--error-color) 14%, transparent)",
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete permanently</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold bg-main transition-all active:scale-95"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
