"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  Copy,
  Download,
  LayoutGrid,
  RectangleHorizontal,
  Share2,
  X,
} from "lucide-react";
import type {
  MonkeyTypeProfile,
  MonkeyTypeResult,
  ThemeDefinition,
} from "@/types/mtdb";
import type { OverviewKpis, PbMatrixRow } from "@/lib/analytics";
import { computeTrendSeries } from "@/lib/analytics";

export type ShareCardStyle = "classic" | "heatmap" | "banner";

const CARD_STYLES: Array<{
  id: ShareCardStyle;
  label: string;
  width: number;
  height: number;
  icon: React.ReactNode;
}> = [
  {
    id: "classic",
    label: "Classic",
    width: 900,
    height: 480,
    icon: <LayoutGrid className="w-3.5 h-3.5" />,
  },
  {
    id: "heatmap",
    label: "Heatmap Card",
    width: 900,
    height: 520,
    icon: <CalendarDays className="w-3.5 h-3.5" />,
  },
  {
    id: "banner",
    label: "Discord Banner",
    width: 1000,
    height: 320,
    icon: <RectangleHorizontal className="w-3.5 h-3.5" />,
  },
];

interface ShareCardModalProps {
  open: boolean;
  onClose: () => void;
  profile: MonkeyTypeProfile | null;
  kpis: OverviewKpis;
  pbMatrix: PbMatrixRow[];
  results: MonkeyTypeResult[];
  theme: ThemeDefinition;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return hex;
}

function drawSparkline(
  ctx: CanvasRenderingContext2D,
  results: MonkeyTypeResult[],
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  color: string
) {
  const trend = computeTrendSeries(results, 8).slice(-35);
  if (trend.length <= 1) return;

  const minW = Math.min(...trend.map((p) => p.rollingWpm)) - 4;
  const maxW = Math.max(...trend.map((p) => p.rollingWpm)) + 4;
  const span = Math.max(1, maxW - minW);

  ctx.beginPath();
  trend.forEach((pt, i) => {
    const px = gx + (i / (trend.length - 1)) * gw;
    const py = gy + gh - ((pt.rollingWpm - minW) / span) * gh;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  const lastPt = trend[trend.length - 1];
  const lx = gx + gw;
  const ly = gy + gh - ((lastPt.rollingWpm - minW) / span) * gh;
  ctx.beginPath();
  ctx.arc(lx, ly, 5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function ShareCardModal({
  open,
  onClose,
  profile,
  kpis,
  pbMatrix,
  results,
  theme,
}: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [style, setStyle] = useState<ShareCardStyle>("classic");
  const [copied, setCopied] = useState(false);

  const activeSpec =
    CARD_STYLES.find((s) => s.id === style) ?? CARD_STYLES[0];

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = activeSpec.width;
    const H = activeSpec.height;
    const dpr = 2;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Outer card background
    drawRoundedRect(ctx, 0, 0, W, H, 32);
    ctx.fillStyle = theme.bgColor;
    ctx.fill();

    // Subtle soft accent glow top-right
    const glow = ctx.createRadialGradient(W - 140, 80, 10, W - 140, 80, 340);
    glow.addColorStop(0, hexToRgba(theme.mainColor, 0.16));
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const userName = profile?.name || "MonkeyType Typist";
    const dateText = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    if (style === "classic") {
      // Header
      ctx.fillStyle = theme.mainColor;
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText("mtdb", 48, 56);

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${userName} · ${theme.label}`, 124, 55);

      ctx.textAlign = "right";
      ctx.fillText(dateText, W - 48, 55);
      ctx.textAlign = "left";

      // Hero Best WPM Card
      drawRoundedRect(ctx, 48, 86, 290, 180, 24);
      ctx.fillStyle = theme.subAltColor;
      ctx.fill();

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Personal Best", 74, 122);

      ctx.fillStyle = theme.mainColor;
      ctx.font = '700 72px "JetBrains Mono", monospace';
      ctx.fillText(String(kpis.bestWpm), 72, 202);

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillText("WPM", 74, 232);

      ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(kpis.bestWpmMeta, 134, 232);

      // Secondary KPI pills (2x2 grid next to hero)
      const miniStats = [
        {
          label: "Last 10 Avg",
          value: kpis.recentAvgWpm > 0 ? `${kpis.recentAvgWpm} wpm` : "—",
        },
        {
          label: "Accuracy",
          value: kpis.recentAvgAcc > 0 ? `${kpis.recentAvgAcc}%` : "—",
        },
        {
          label: "Consistency",
          value: kpis.avgConsistency > 0 ? `${kpis.avgConsistency}%` : "—",
        },
        { label: "Completed", value: `${kpis.totalTests} tests` },
      ];

      miniStats.forEach((stat, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = 358 + col * 256;
        const by = 86 + row * 98;
        drawRoundedRect(ctx, bx, by, 238, 82, 20);
        ctx.fillStyle = theme.subAltColor;
        ctx.fill();

        ctx.fillStyle = theme.subColor;
        ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(stat.label, bx + 22, by + 30);

        ctx.fillStyle = theme.textColor;
        ctx.font = '700 24px "JetBrains Mono", monospace';
        ctx.fillText(stat.value, bx + 22, by + 62);
      });

      // Bottom Left: 15s / 30s / 60s PBs
      drawRoundedRect(ctx, 48, 286, 404, 146, 24);
      ctx.fillStyle = theme.subAltColor;
      ctx.fill();

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Time Personal Bests", 74, 320);

      const pbModes = ["15", "30", "60"];
      pbModes.forEach((sec, idx) => {
        const match = pbMatrix
          .filter((r) => r.mode === "time" && r.mode2 === sec)
          .sort((a, b) => b.bestWpm - a.bestWpm)[0];
        const cx = 74 + idx * 124;

        ctx.fillStyle = theme.subColor;
        ctx.font = '500 13px "JetBrains Mono", monospace';
        ctx.fillText(`${sec}s`, cx, 354);

        ctx.fillStyle = match ? theme.mainColor : theme.subColor;
        ctx.font = '700 32px "JetBrains Mono", monospace';
        ctx.fillText(match ? String(match.bestWpm) : "—", cx, 392);

        ctx.fillStyle = theme.subColor;
        ctx.font = '500 12px "JetBrains Mono", monospace';
        ctx.fillText(match ? `${match.accAtPb}% acc` : "no runs", cx, 414);
      });

      // Bottom Right: Learning Curve Sparkline
      drawRoundedRect(ctx, 472, 286, 380, 146, 24);
      ctx.fillStyle = theme.subAltColor;
      ctx.fill();

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Recent Trend", 498, 320);

      if (results.length > 1) {
        drawSparkline(ctx, results, 498, 338, 328, 72, theme.mainColor);
      } else {
        ctx.fillStyle = theme.subColor;
        ctx.font = '500 13px "JetBrains Mono", monospace';
        ctx.fillText("Sync ApeKey or CSV for trend curve", 498, 378);
      }
    } else if (style === "heatmap") {
      // Header
      ctx.fillStyle = theme.mainColor;
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText("mtdb", 48, 54);

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${userName} · 6-Month Activity`, 124, 53);

      ctx.textAlign = "right";
      ctx.fillText(dateText, W - 48, 53);
      ctx.textAlign = "left";

      // Top 4 KPI blocks
      const kpiCards = [
        {
          label: "Best Speed",
          value: `${kpis.bestWpm}`,
          unit: "wpm",
          accent: true,
        },
        {
          label: "Last 10 Avg",
          value: kpis.recentAvgWpm > 0 ? `${kpis.recentAvgWpm}` : "—",
          unit: kpis.recentAvgWpm > 0 ? "wpm" : "",
          accent: false,
        },
        {
          label: "Accuracy",
          value: kpis.recentAvgAcc > 0 ? `${kpis.recentAvgAcc}%` : "—",
          unit: "",
          accent: false,
        },
        {
          label: "Streak",
          value: `${kpis.currentStreakDays}d`,
          unit: `${kpis.totalTests} runs`,
          accent: false,
        },
      ];

      kpiCards.forEach((card, idx) => {
        const bx = 48 + idx * 206;
        const by = 82;
        drawRoundedRect(ctx, bx, by, 188, 108, 22);
        ctx.fillStyle = theme.subAltColor;
        ctx.fill();

        ctx.fillStyle = theme.subColor;
        ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(card.label, bx + 20, by + 32);

        ctx.fillStyle = card.accent ? theme.mainColor : theme.textColor;
        ctx.font = '700 34px "JetBrains Mono", monospace';
        ctx.fillText(card.value, bx + 20, by + 76);

        if (card.unit) {
          ctx.fillStyle = theme.subColor;
          ctx.font = '500 12px "JetBrains Mono", monospace';
          ctx.fillText(card.unit, bx + 20, by + 96);
        }
      });

      // Bottom Heatmap Container
      drawRoundedRect(ctx, 48, 212, 804, 260, 24);
      ctx.fillStyle = theme.subAltColor;
      ctx.fill();

      // Build 26-week (182 days) counts
      const weeks = 26;
      const dayCounts = new Map<string, number>();
      let activeDays = 0;
      let maxCount = 1;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const startDate = new Date(today);
      startDate.setDate(startDate.getDate() - (weeks * 7 - 1) - today.getDay());

      for (const r of results) {
        const d = new Date(r.timestamp);
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        const next = (dayCounts.get(key) ?? 0) + 1;
        dayCounts.set(key, next);
        if (next > maxCount) maxCount = next;
      }

      // Draw grid
      const cell = 22;
      const gap = 6;
      const gridStartX = 86;
      const gridStartY = 262;
      const dayLabels = ["", "Mon", "", "Wed", "", "Fri", ""];

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 11px "JetBrains Mono", monospace';
      dayLabels.forEach((lbl, row) => {
        if (!lbl) return;
        ctx.fillText(lbl, 58, gridStartY + row * (cell + gap) + 15);
      });

      let totalInWindow = 0;
      for (let w = 0; w < weeks; w++) {
        for (let d = 0; d < 7; d++) {
          const cur = new Date(startDate);
          cur.setDate(startDate.getDate() + w * 7 + d);
          if (cur > today) continue;
          const key = `${cur.getFullYear()}-${cur.getMonth()}-${cur.getDate()}`;
          const count = dayCounts.get(key) ?? 0;
          if (count > 0) {
            activeDays++;
            totalInWindow += count;
          }

          let fill = hexToRgba(theme.subColor, 0.14);
          if (count > 0) {
            const ratio = count / maxCount;
            if (ratio >= 0.75) fill = theme.mainColor;
            else if (ratio >= 0.45) fill = hexToRgba(theme.mainColor, 0.72);
            else if (ratio >= 0.2) fill = hexToRgba(theme.mainColor, 0.46);
            else fill = hexToRgba(theme.mainColor, 0.26);
          }

          const cx = gridStartX + w * (cell + gap);
          const cy = gridStartY + d * (cell + gap);
          drawRoundedRect(ctx, cx, cy, cell, cell, 6);
          ctx.fillStyle = fill;
          ctx.fill();
        }
      }

      // Heatmap header text
      ctx.fillStyle = theme.textColor;
      ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Typing Consistency Heatmap", 74, 244);

      ctx.textAlign = "right";
      ctx.fillStyle = theme.subColor;
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText(
        results.length > 0
          ? `${totalInWindow} tests · ${activeDays} active days`
          : "Sync ApeKey or CSV for activity history",
        826,
        244
      );
      ctx.textAlign = "left";
    } else if (style === "banner") {
      // Wide Discord Profile Banner (1000 x 320)
      // Left: Brand + User + Hero Best WPM
      drawRoundedRect(ctx, 36, 36, 300, 248, 26);
      ctx.fillStyle = theme.subAltColor;
      ctx.fill();

      ctx.fillStyle = theme.mainColor;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText("mtdb", 62, 74);

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(userName, 122, 73);

      ctx.fillStyle = theme.mainColor;
      ctx.font = '700 76px "JetBrains Mono", monospace';
      ctx.fillText(String(kpis.bestWpm), 60, 186);

      ctx.fillStyle = theme.textColor;
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText("BEST WPM", 62, 222);

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(kpis.bestWpmMeta, 62, 252);

      // Center: 15s / 30s / 60s PBs
      drawRoundedRect(ctx, 356, 36, 320, 248, 26);
      ctx.fillStyle = theme.subAltColor;
      ctx.fill();

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Personal Bests", 382, 72);

      const pbModes = ["15", "30", "60"];
      pbModes.forEach((sec, idx) => {
        const match = pbMatrix
          .filter((r) => r.mode === "time" && r.mode2 === sec)
          .sort((a, b) => b.bestWpm - a.bestWpm)[0];
        const rowY = 114 + idx * 56;

        ctx.fillStyle = theme.subColor;
        ctx.font = '600 14px "JetBrains Mono", monospace';
        ctx.fillText(`${sec}s`, 382, rowY);

        ctx.fillStyle = match ? theme.mainColor : theme.subColor;
        ctx.font = '700 28px "JetBrains Mono", monospace';
        ctx.fillText(match ? `${match.bestWpm}` : "—", 446, rowY + 4);

        ctx.textAlign = "right";
        ctx.fillStyle = theme.subColor;
        ctx.font = '500 13px "JetBrains Mono", monospace';
        ctx.fillText(match ? `${match.accAtPb}% acc` : "no runs", 650, rowY);
        ctx.textAlign = "left";
      });

      // Right: Trend + Summary
      drawRoundedRect(ctx, 696, 36, 268, 248, 26);
      ctx.fillStyle = theme.subAltColor;
      ctx.fill();

      ctx.fillStyle = theme.subColor;
      ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Recent Trend", 722, 72);

      if (results.length > 1) {
        drawSparkline(ctx, results, 722, 94, 216, 84, theme.mainColor);
      } else {
        ctx.fillStyle = theme.subColor;
        ctx.font = '500 12px "JetBrains Mono", monospace';
        ctx.fillText("Public profile preview", 722, 138);
      }

      // Bottom metrics inside right card
      ctx.fillStyle = theme.textColor;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(
        kpis.recentAvgAcc > 0 ? `${kpis.recentAvgAcc}%` : `${kpis.currentStreakDays}d`,
        722,
        232
      );
      ctx.fillStyle = theme.subColor;
      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(kpis.recentAvgAcc > 0 ? "Accuracy" : "Streak", 722, 254);

      ctx.fillStyle = theme.textColor;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(`${kpis.totalTests}`, 838, 232);
      ctx.fillStyle = theme.subColor;
      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Completed", 838, 254);
    }
  }, [open, style, activeSpec, profile, kpis, pbMatrix, results, theme]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `mtdb-${style}-${theme.name}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.clipboard) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {
        handleDownload();
      }
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="share-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
          onClick={onClose}
        >
          <motion.div
            key="share-panel"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}
            className="surface-elevated w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Share2 className="w-4 h-4 text-main" />
                <span>Shareable Stats Card</span>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="inline-flex p-1 rounded-full"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--bg-color) 70%, transparent)",
                  }}
                >
                  {CARD_STYLES.map((opt) => {
                    const isActive = style === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStyle(opt.id)}
                        className="relative inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors"
                        style={{
                          color: isActive
                            ? "var(--bg-color)"
                            : "var(--sub-color)",
                        }}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="shareCardStylePill"
                            transition={{
                              type: "spring",
                              stiffness: 460,
                              damping: 34,
                            }}
                            className="absolute inset-0 rounded-full"
                            style={{ backgroundColor: "var(--main-color)" }}
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          {opt.icon}
                          <span>{opt.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-full text-sub hover:text-[color:var(--text-color)]"
                  aria-label="Close share card modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="rounded-2xl overflow-hidden border">
                <canvas
                  ref={canvasRef}
                  className="w-full h-auto block"
                  style={{
                    aspectRatio: `${activeSpec.width} / ${activeSpec.height}`,
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-sub">
                  {activeSpec.label} ({activeSpec.width}×{activeSpec.height} · 2x
                  Retina) · Theme: {theme.label}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-4 py-2 rounded-full text-xs font-medium border hover:border-[color:var(--main-color)] transition-colors inline-flex items-center gap-1.5"
                    style={{ backgroundColor: "var(--bg-color)" }}
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-main" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-main" />
                        <span>Copy for Discord</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="px-4 py-2 rounded-full text-xs font-semibold bg-main inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PNG</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
