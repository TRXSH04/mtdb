"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  Search,
  Trash2,
  Trophy,
} from "lucide-react";
import type { MonkeyTypeResult } from "@/types/mtdb";
import { getModeLabel } from "@/lib/analytics";
import type { ConfirmDialogRequest } from "@/components/ConfirmModal";

interface HistorySectionProps {
  results: MonkeyTypeResult[];
  deletedCount: number;
  onDeleteResult: (id: string) => Promise<void>;
  onBulkDeleteResults: (ids: string[]) => Promise<void>;
  onRequestConfirm: (req: ConfirmDialogRequest) => void;
  onInspectTest: (test: MonkeyTypeResult) => void;
}

type SortKey = "timestamp" | "wpm" | "acc" | "consistency";

export function HistorySection({
  results,
  deletedCount,
  onDeleteResult,
  onBulkDeleteResults,
  onRequestConfirm,
  onInspectTest,
}: HistorySectionProps) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("timestamp");
  const [sortAsc, setSortAsc] = useState(false);
  const [outliersOnly, setOutliersOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visibleCount, setVisibleCount] = useState(50);

  const { outlierIds, modeAvgMap } = useMemo(() => {
    const modeSums = new Map<string, { sum: number; count: number }>();
    for (const r of results) {
      const k = `${r.mode}:${r.mode2}`;
      const prev = modeSums.get(k);
      if (!prev) modeSums.set(k, { sum: r.wpm, count: 1 });
      else {
        prev.sum += r.wpm;
        prev.count += 1;
      }
    }

    const avgMap = new Map<string, number>();
    for (const [k, stat] of modeSums.entries()) {
      avgMap.set(k, stat.sum / stat.count);
    }

    const set = new Set<string>();
    for (const r of results) {
      const k = `${r.mode}:${r.mode2}`;
      const stat = modeSums.get(k);
      const modeAvg = stat && stat.count >= 4 ? stat.sum / stat.count : 0;
      const isLowWpm = modeAvg > 0 && r.wpm < modeAvg * 0.78;
      const isLowAcc = r.acc < 88;
      if (isLowWpm || isLowAcc) {
        set.add(r._id);
      }
    }
    return { outlierIds: set, modeAvgMap: avgMap };
  }, [results]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = results.filter((r) => {
      if (outliersOnly && !outlierIds.has(r._id)) return false;
      if (!q) return true;
      const modeStr = getModeLabel(r).toLowerCase();
      return (
        modeStr.includes(q) ||
        r.language.toLowerCase().includes(q) ||
        String(r.mode).toLowerCase().includes(q) ||
        (r.punctuation && "punctuation".includes(q)) ||
        (r.numbers && "numbers".includes(q))
      );
    });

    return [...list].sort((a, b) => {
      const diff = (a[sortKey] ?? 0) - (b[sortKey] ?? 0);
      return sortAsc ? diff : -diff;
    });
  }, [results, search, sortKey, sortAsc, outliersOnly, outlierIds]);

  const visibleRows = filtered.slice(0, visibleCount);
  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((r) => selectedIds.has(r._id));

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleRows.map((r) => r._id)));
    }
  };

  const requestSingleDelete = (r: MonkeyTypeResult) => {
    onRequestConfirm({
      title: `Delete ${Math.round(r.wpm * 10) / 10} WPM test (${getModeLabel(r)})?`,
      description:
        "This test will be permanently hidden from all local charts, stats, and PBs, and ignored on future MonkeyType syncs.",
      confirmLabel: "Delete test",
      onConfirm: async () => {
        await onDeleteResult(r._id);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(r._id);
          return next;
        });
      },
    });
  };

  const requestBulkDelete = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    onRequestConfirm({
      title: `Delete ${ids.length} selected test${ids.length === 1 ? "" : "s"}?`,
      description:
        "All selected tests will be permanently hidden from local charts, stats, and PBs, and ignored on future syncs.",
      confirmLabel: `Delete ${ids.length} test${ids.length === 1 ? "" : "s"}`,
      onConfirm: async () => {
        await onBulkDeleteResults(ids);
        setSelectedIds(new Set());
      },
    });
  };

  return (
    <section className="surface-card rounded-3xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b">
          <div>
            <h2 className="text-base font-semibold">
              Test History ({filtered.length})
            </h2>
            <p className="text-xs text-sub mt-0.5">
              Click any row for full details · deleted tests stay hidden locally
              {deletedCount > 0 ? ` · ${deletedCount} hidden` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOutliersOnly((v) => !v);
                setSelectedIds(new Set());
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono-num border transition-colors"
              style={{
                backgroundColor: outliersOnly
                  ? "color-mix(in srgb, var(--error-color) 18%, transparent)"
                  : "var(--bg-color)",
                borderColor: outliersOnly ? "var(--error-color)" : undefined,
                color: outliersOnly ? "var(--error-color)" : "var(--sub-color)",
              }}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Outliers ({outlierIds.size})</span>
            </button>

            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={requestBulkDelete}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all active:scale-95"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--error-color) 18%, transparent)",
                  color: "var(--error-color)",
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete selected ({selectedIds.size})</span>
              </button>
            )}

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-sub absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by mode, language..."
                className="w-full pl-9 pr-3.5 py-1.5 rounded-full text-xs font-mono-num border outline-none"
                style={{
                  backgroundColor: "var(--bg-color)",
                  color: "var(--text-color)",
                }}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-sub border-b">
                <th className="py-3.5 pl-6 pr-2 w-8">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    className="accent-[color:var(--main-color)] cursor-pointer"
                    aria-label="Select all visible tests"
                  />
                </th>
                <th className="py-3.5 px-3 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort("timestamp")}
                    className="inline-flex items-center gap-1 px-2 py-1 -mx-2 rounded-full hover:bg-white/[0.06] hover:text-[color:var(--text-color)] transition-colors"
                    style={{
                      color: sortKey === "timestamp" ? "var(--main-color)" : undefined,
                    }}
                  >
                    Date <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium">Mode</th>
                <th className="py-3.5 px-4 font-medium">Language</th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("wpm")}
                    className="inline-flex items-center gap-1 px-2 py-1 -mx-2 rounded-full hover:bg-white/[0.06] hover:text-[color:var(--text-color)] transition-colors"
                    style={{
                      color: sortKey === "wpm" ? "var(--main-color)" : undefined,
                    }}
                  >
                    WPM <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium text-right">Raw</th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("acc")}
                    className="inline-flex items-center gap-1 px-2 py-1 -mx-2 rounded-full hover:bg-white/[0.06] hover:text-[color:var(--text-color)] transition-colors"
                    style={{
                      color: sortKey === "acc" ? "var(--main-color)" : undefined,
                    }}
                  >
                    Acc <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("consistency")}
                    className="inline-flex items-center gap-1 px-2 py-1 -mx-2 rounded-full hover:bg-white/[0.06] hover:text-[color:var(--text-color)] transition-colors"
                    style={{
                      color: sortKey === "consistency" ? "var(--main-color)" : undefined,
                    }}
                  >
                    Cons <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-6 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-sm text-sub">
                    {outliersOnly
                      ? "No outliers detected — your consistency is clean!"
                      : "No tests found."}
                  </td>
                </tr>
              ) : (
                visibleRows.map((r) => {
                  const isOutlier = outlierIds.has(r._id);
                  const isChecked = selectedIds.has(r._id);
                  const dateStr = new Date(r.timestamp).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <tr
                      key={r._id}
                      onClick={() => onInspectTest(r)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isChecked
                          ? "color-mix(in srgb, var(--main-color) 8%, transparent)"
                          : undefined,
                      }}
                    >
                      <td
                        className="py-3 pl-6 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(r._id)}
                          className="accent-[color:var(--main-color)] cursor-pointer"
                          aria-label="Select test"
                        />
                      </td>
                      <td className="py-3 px-3 text-xs font-mono-num text-sub whitespace-nowrap">
                        {dateStr}
                      </td>
                      <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                        <span>{getModeLabel(r)}</span>
                        {r.punctuation && (
                          <span className="ml-1.5 text-[11px] text-main">
                            @punc
                          </span>
                        )}
                        {r.numbers && (
                          <span className="ml-1.5 text-[11px] text-main">
                            #num
                          </span>
                        )}
                        {isOutlier && (
                          <span
                            className="ml-1.5 text-[10px] px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor:
                                "color-mix(in srgb, var(--error-color) 16%, transparent)",
                              color: "var(--error-color)",
                            }}
                          >
                            outlier
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-sub">
                        {r.language}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          {r.isPb && <Trophy className="w-3.5 h-3.5 text-main" />}
                          <span className={r.isPb ? "text-main" : ""}>
                            {Math.round(r.wpm * 10) / 10}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-sub">
                        {Math.round(r.rawWpm * 10) / 10}
                      </td>
                      <td
                        className="py-3 px-4 text-right font-mono-num"
                        style={{
                          color: r.acc < 88 ? "var(--error-color)" : undefined,
                        }}
                      >
                        {Math.round(r.acc * 10) / 10}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-sub">
                        {r.consistency > 0
                          ? `${Math.round(r.consistency * 10) / 10}%`
                          : "—"}
                      </td>
                      <td
                        className="py-3 px-6 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => requestSingleDelete(r)}
                          className="p-2 rounded-full text-sub hover:text-err hover:bg-white/[0.06] transition-all active:scale-90"
                          title="Permanently hide this test locally"
                          aria-label="Delete test locally"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > visibleCount && (
          <div className="px-6 py-4 border-t text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 50)}
              className="px-4 py-1.5 rounded-full text-xs font-mono-num border hover:border-[color:var(--main-color)] text-main transition-all active:scale-95"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--bg-color) 65%, transparent)",
              }}
            >
              Load 50 more ({filtered.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </section>

  );
}
