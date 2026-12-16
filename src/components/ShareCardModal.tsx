"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Download, Share2, X } from "lucide-react";
import type {
  MonkeyTypeProfile,
  MonkeyTypeResult,
  ThemeDefinition,
} from "@/types/mtdb";
import type { OverviewKpis, PbMatrixRow } from "@/lib/analytics";
import { computeTrendSeries } from "@/lib/analytics";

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
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 900;
    const H = 480;
    const dpr = 2;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    // Outer card background
    drawRoundedRect(ctx, 0, 0, W, H, 32);
    ctx.fillStyle = theme.bgColor;
    ctx.fill();

    // Subtle soft accent glow top-right
    const glow = ctx.createRadialGradient(W - 140, 80, 10, W - 140, 80, 320);
    glow.addColorStop(0, `${theme.mainColor}26`);
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Header
    ctx.fillStyle = theme.mainColor;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText("mtdb", 48, 56);

    ctx.fillStyle = theme.subColor;
    ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    const userName = profile?.name || "MonkeyType Typist";
    ctx.fillText(`${userName} · ${theme.label}`, 124, 55);

    // Date top-right
    const dateText = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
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
      { label: "Last 10 Avg", value: `${kpis.recentAvgWpm} wpm` },
      { label: "Accuracy", value: `${kpis.recentAvgAcc}%` },
      { label: "Consistency", value: `${kpis.avgConsistency}%` },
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

    const trend = computeTrendSeries(results, 8).slice(-35);
    if (trend.length > 1) {
      const minW = Math.min(...trend.map((p) => p.rollingWpm)) - 4;
      const maxW = Math.max(...trend.map((p) => p.rollingWpm)) + 4;
      const span = Math.max(1, maxW - minW);

      const gx = 498;
      const gy = 338;
      const gw = 328;
      const gh = 72;

      ctx.beginPath();
      trend.forEach((pt, i) => {
        const px = gx + (i / (trend.length - 1)) * gw;
        const py = gy + gh - ((pt.rollingWpm - minW) / span) * gh;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = theme.mainColor;
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();

      // End dot
      const lastPt = trend[trend.length - 1];
      const lx = gx + gw;
      const ly = gy + gh - ((lastPt.rollingWpm - minW) / span) * gh;
      ctx.beginPath();
      ctx.arc(lx, ly, 5, 0, Math.PI * 2);
      ctx.fillStyle = theme.mainColor;
      ctx.fill();
    }
  }, [open, profile, kpis, pbMatrix, results, theme]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `mtdb-stats-${theme.name}.png`;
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
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Share2 className="w-4 h-4 text-main" />
            <span>Shareable Stats Card</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-sub hover:text-[color:var(--text-color)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-2xl overflow-hidden border">
            <canvas
              ref={canvasRef}
              className="w-full h-auto block"
              style={{ aspectRatio: "900 / 480" }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-sub">
              Rendered in your active theme ({theme.label}) · 2x Retina PNG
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
