"use client";

import React, { useMemo, useState } from "react";
import { Calendar } from "lucide-react";
import type { MonkeyTypeResult } from "@/types/mtdb";

interface ActivityHeatmapProps {
  results: MonkeyTypeResult[];
}

interface DayCell {
  key: string;
  dateLabel: string;
  count: number;
  avgWpm: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function ActivityHeatmap({ results }: ActivityHeatmapProps) {
  const [hovered, setHovered] = useState<DayCell | null>(null);

  const { weeks, activeDays, totalInWindow } = useMemo(() => {
    const byDay = new Map<string, { count: number; sumWpm: number }>();
    for (const r of results) {
      const d = new Date(r.timestamp);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
      const prev = byDay.get(key);
      if (!prev) {
        byDay.set(key, { count: 1, sumWpm: r.wpm });
      } else {
        prev.count += 1;
        prev.sumWpm += r.wpm;
      }
    }

    // Build last 26 weeks ending today (aligned to Sunday..Saturday columns)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const totalWeeks = 26;
    const endDay = new Date(today);
    const startDay = new Date(today);
    startDay.setDate(startDay.getDate() - (totalWeeks * 7 - 1) - startDay.getDay());

    const maxCount = Math.max(
      1,
      ...Array.from(byDay.values()).map((v) => v.count)
    );

    const grid: DayCell[][] = [];
    let currentWeek: DayCell[] = [];
    let activeDaysCount = 0;
    let totalCount = 0;

    const cursor = new Date(startDay);
    while (cursor <= endDay) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(cursor.getDate()).padStart(2, "0")}`;
      const stats = byDay.get(key);
      const count = stats?.count ?? 0;
      const avgWpm = stats ? Math.round((stats.sumWpm / stats.count) * 10) / 10 : 0;

      if (count > 0) {
        activeDaysCount++;
        totalCount += count;
      }

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (count > 0) {
        const ratio = count / maxCount;
        if (ratio <= 0.25) level = 1;
        else if (ratio <= 0.5) level = 2;
        else if (ratio <= 0.75) level = 3;
        else level = 4;
      }

      currentWeek.push({
        key,
        dateLabel: cursor.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        count,
        avgWpm,
        level,
      });

      if (currentWeek.length === 7) {
        grid.push(currentWeek);
        currentWeek = [];
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    if (currentWeek.length > 0) {
      grid.push(currentWeek);
    }

    return {
      weeks: grid,
      activeDays: activeDaysCount,
      totalInWindow: totalCount,
    };
  }, [results]);

  const levelColor = (level: 0 | 1 | 2 | 3 | 4) => {
    if (level === 0) {
      return "color-mix(in srgb, var(--sub-color) 14%, transparent)";
    }
    const pct = level === 1 ? 30 : level === 2 ? 52 : level === 3 ? 76 : 100;
    return `color-mix(in srgb, var(--main-color) ${pct}%, transparent)`;
  };

  return (
    <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-main" />
          <h2 className="text-sm font-semibold">Activity (Last 6 Months)</h2>
          <span className="text-xs font-mono-num text-sub">
            · {totalInWindow} tests across {activeDays} days
          </span>
        </div>

        <div className="text-xs font-mono-num text-sub h-4">
          {hovered ? (
            <span>
              <span className="text-[color:var(--text-color)]">
                {hovered.dateLabel}
              </span>
              {hovered.count > 0
                ? ` · ${hovered.count} test${hovered.count === 1 ? "" : "s"} · ${hovered.avgWpm} avg WPM`
                : " · no tests"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className="w-2.5 h-2.5 rounded-[2px] inline-block"
                  style={{ backgroundColor: levelColor(lvl) }}
                />
              ))}
              <span>More</span>
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1 min-w-max">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1">
              {week.map((cell) => (
                <button
                  key={cell.key}
                  type="button"
                  onMouseEnter={() => setHovered(cell)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(cell)}
                  onBlur={() => setHovered(null)}
                  className="w-3.5 h-3.5 rounded-[5px] transition-transform hover:scale-125 focus:outline-none"
                  style={{ backgroundColor: levelColor(cell.level) }}
                  aria-label={`${cell.dateLabel}: ${cell.count} tests`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
