"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FileSpreadsheet,
  KeyRound,
  Keyboard,
  RefreshCw,
  Terminal,
  X,
} from "lucide-react";

interface WelcomeModalProps {
  open: boolean;
  syncing: boolean;
  onClose: () => void;
  onConnectApeKey: (apeKey: string) => Promise<void>;
  onImportCsvFile: (file: File) => Promise<void>;
}

export function WelcomeModal({
  open,
  syncing,
  onClose,
  onConnectApeKey,
  onImportCsvFile,
}: WelcomeModalProps) {
  const [apeKey, setApeKey] = useState("");
  const csvInputRef = useRef<HTMLInputElement>(null);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apeKey.trim()) return;
    await onConnectApeKey(apeKey.trim());
    setApeKey("");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="welcome-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[65] flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.62)" }}
          onClick={onClose}
        >
          <motion.div
            key="welcome-panel"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="surface-elevated w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  await onImportCsvFile(file);
                  onClose();
                }
                e.target.value = "";
              }}
            />

            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-main flex items-center justify-center shrink-0">
                  <Keyboard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold font-mono-num tracking-tight">
                    Welcome to mtdb
                  </h2>
                  <p className="text-xs text-sub mt-0.5">
                    Your MonkeyType stats, cleaner and faster — stored privately
                    in your browser.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full text-sub hover:text-[color:var(--text-color)] hover:bg-white/[0.06] transition-colors"
                aria-label="Close welcome screen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Two connection paths */}
            <div className="px-6 pb-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Option 1: ApeKey */}
              <div
                className="rounded-2xl p-5 border flex flex-col justify-between gap-4"
                style={{ backgroundColor: "var(--bg-color)" }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <KeyRound className="w-4 h-4 text-main" />
                      <span>Live Sync (ApeKey)</span>
                    </div>
                    <span
                      className="text-[10px] font-mono-num px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--main-color) 16%, transparent)",
                        color: "var(--main-color)",
                      }}
                    >
                      recommended
                    </span>
                  </div>

                  <ol className="space-y-1.5 text-xs text-sub list-decimal list-inside leading-relaxed">
                    <li>
                      Open MonkeyType →{" "}
                      <span className="font-mono-num text-[color:var(--text-color)]">
                        Settings → Account → Ape Keys
                      </span>
                    </li>
                    <li>
                      Create a key and switch its{" "}
                      <span className="text-[color:var(--text-color)]">
                        Active
                      </span>{" "}
                      toggle on
                    </li>
                    <li>Paste it below to sync your tests & presets</li>
                  </ol>
                </div>

                <form onSubmit={handleConnect} className="space-y-2">
                  <input
                    type="password"
                    value={apeKey}
                    onChange={(e) => setApeKey(e.target.value)}
                    placeholder="Paste your ApeKey..."
                    className="w-full px-3.5 py-2 rounded-full text-xs font-mono-num border outline-none"
                    style={{
                      backgroundColor: "var(--sub-alt-color)",
                      color: "var(--text-color)",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={syncing || !apeKey.trim()}
                    className="w-full py-2 px-4 rounded-full text-xs font-semibold bg-main inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`}
                    />
                    <span>{syncing ? "Syncing..." : "Connect & Sync"}</span>
                  </button>
                </form>
              </div>

              {/* Option 2: CSV Import */}
              <div
                className="rounded-2xl p-5 border flex flex-col justify-between gap-4"
                style={{ backgroundColor: "var(--bg-color)" }}
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <FileSpreadsheet className="w-4 h-4 text-main" />
                    <span>Import CSV History</span>
                  </div>

                  <ol className="space-y-1.5 text-xs text-sub list-decimal list-inside leading-relaxed">
                    <li>
                      Open MonkeyType →{" "}
                      <span className="font-mono-num text-[color:var(--text-color)]">
                        Account → Export CSV
                      </span>
                    </li>
                    <li>
                      Download your{" "}
                      <span className="font-mono-num text-[color:var(--text-color)]">
                        results.csv
                      </span>{" "}
                      file
                    </li>
                    <li>
                      Import it here — includes tests older than the 1,000-test
                      API limit
                    </li>
                  </ol>
                </div>

                <button
                  type="button"
                  onClick={() => csvInputRef.current?.click()}
                  className="w-full py-2 px-4 rounded-full text-xs font-semibold border hover:border-[color:var(--main-color)] transition-all active:scale-95 inline-flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: "var(--sub-alt-color)",
                    color: "var(--text-color)",
                  }}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-main" />
                  <span>Choose CSV File</span>
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t">
              <div className="inline-flex items-center gap-2 text-xs text-sub font-mono-num">
                <Terminal className="w-3.5 h-3.5 text-main" />
                <span>Press Esc anytime for themes, presets & commands</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-full text-xs font-medium border hover:border-[color:var(--main-color)] text-main transition-all active:scale-95"
                style={{ backgroundColor: "var(--bg-color)" }}
              >
                Explore Demo First
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
