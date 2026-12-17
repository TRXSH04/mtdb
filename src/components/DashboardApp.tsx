"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  HelpCircle,
  History,
  KeyRound,
  Keyboard,
  LayoutDashboard,
  Palette,
  RefreshCw,
  Settings,
  Share2,
  Target,
  Terminal,
  TrendingUp,
  Users,
} from "lucide-react";
import type {
  CustomBackgroundSettings,
  MonkeyTypePreset,
  MonkeyTypeResult,
  PersonalGoal,
  PublicProfilePreview,
  StoreData,
  ThemeDefinition,
} from "@/types/mtdb";
import {
  computeGoalProgress,
  computeOverviewKpis,
  computePbMatrix,
  getModeLabel,
  type OverviewKpis,
  type PbMatrixRow,
} from "@/lib/analytics";
import { computeAchievements } from "@/lib/achievements";
import { applyThemeToDocument, getThemeByName } from "@/lib/themes";
import { applyFontToDocument, getFontById } from "@/lib/fonts";
import { generateDemoData } from "@/lib/demoData";
import {
  createInitialStoreData,
  loadClientStore,
  saveClientStore,
} from "@/lib/clientStore";
import {
  exportFullBackupJson,
  exportResultsToCsv,
  parseMonkeyTypeCsv,
  triggerFileDownload,
} from "@/lib/csvBackup";
import {
  parseMonkeyTypeConfigToPreset,
  type RawMonkeyTypeConfig,
} from "@/lib/monkeytype";
import { CommandLine, type DashboardTab } from "@/components/CommandLine";
import { OverviewSection } from "@/components/OverviewSection";
import { ProgressSection } from "@/components/ProgressSection";
import { HistorySection } from "@/components/HistorySection";
import { GoalsSection } from "@/components/GoalsSection";
import { CompareSection } from "@/components/CompareSection";
import { SettingsModal } from "@/components/SettingsModal";
import { ShareCardModal } from "@/components/ShareCardModal";
import { WelcomeModal } from "@/components/WelcomeModal";
import { TestDetailModal } from "@/components/TestDetailModal";
import {
  ConfirmModal,
  type ConfirmDialogRequest,
} from "@/components/ConfirmModal";

const TABS: Array<{
  id: DashboardTab;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
}> = [
  {
    id: "overview",
    label: "Overview",
    shortcut: "1",
    icon: <LayoutDashboard className="w-3.5 h-3.5" />,
  },
  {
    id: "progress",
    label: "Progress",
    shortcut: "2",
    icon: <TrendingUp className="w-3.5 h-3.5" />,
  },
  {
    id: "history",
    label: "History",
    shortcut: "3",
    icon: <History className="w-3.5 h-3.5" />,
  },
  {
    id: "goals",
    label: "Goals",
    shortcut: "4",
    icon: <Target className="w-3.5 h-3.5" />,
  },
  {
    id: "compare",
    label: "Compare",
    shortcut: "5",
    icon: <Users className="w-3.5 h-3.5" />,
  },
];

interface ToastState {
  message: string;
  kind: "info" | "error";
}

function buildPreviewPbMatrix(preview: PublicProfilePreview): PbMatrixRow[] {
  const rows: PbMatrixRow[] = [];
  for (const sec of ["15", "30", "60", "120"]) {
    const entry = preview.timePbs[sec];
    if (!entry) continue;
    rows.push({
      key: `time|${sec}|public|false|false`,
      mode: "time",
      mode2: sec,
      language: "english",
      punctuation: false,
      numbers: false,
      bestWpm: entry.wpm,
      bestRaw: entry.raw,
      accAtPb: entry.acc,
      consistencyAtPb: 0,
      avgWpm: entry.wpm,
      testCount: 1,
      pbTimestamp: preview.fetchedAt,
    });
  }
  for (const cnt of ["10", "25", "50", "100"]) {
    const entry = preview.wordsPbs[cnt];
    if (!entry) continue;
    rows.push({
      key: `words|${cnt}|public|false|false`,
      mode: "words",
      mode2: cnt,
      language: "english",
      punctuation: false,
      numbers: false,
      bestWpm: entry.wpm,
      bestRaw: entry.raw,
      accAtPb: entry.acc,
      consistencyAtPb: 0,
      avgWpm: entry.wpm,
      testCount: 1,
      pbTimestamp: preview.fetchedAt,
    });
  }
  return rows;
}

function buildPreviewKpis(preview: PublicProfilePreview): OverviewKpis {
  const pbRows = buildPreviewPbMatrix(preview);
  const topRow = pbRows.reduce<PbMatrixRow | null>(
    (best, row) => (!best || row.bestWpm > best.bestWpm ? row : best),
    null
  );
  const avgPbAcc =
    pbRows.length > 0
      ? Math.round(
          (pbRows.reduce((s, r) => s + r.accAtPb, 0) / pbRows.length) * 10
        ) / 10
      : 0;

  return {
    totalTests: preview.completedTests,
    bestWpm: preview.bestWpm,
    bestWpmMeta: topRow
      ? `${getModeLabel({ mode: topRow.mode, mode2: topRow.mode2 })} · public PB`
      : "Public profile",
    bestResultId: null,
    avgWpm: 0,
    recentAvgWpm: 0,
    wpmTrendDelta: 0,
    avgAcc: avgPbAcc,
    recentAvgAcc: avgPbAcc,
    avgConsistency: 0,
    totalTimeSeconds: preview.timeTyping,
    currentStreakDays: preview.streak,
  };
}

export function DashboardApp() {
  const [store, setStore] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [modeFilter, setModeFilter] = useState<string>("all");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [inspectedTest, setInspectedTest] = useState<MonkeyTypeResult | null>(
    null
  );
  const [confirmReq, setConfirmReq] = useState<ConfirmDialogRequest | null>(
    null
  );
  const [toast, setToast] = useState<ToastState | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const didInitialAutoSyncRef = useRef(false);
  const saveDebounceRef = useRef<number | null>(null);

  const demoData = useMemo(() => generateDemoData(), []);

  const showToast = useCallback(
    (message: string, kind: "info" | "error" = "info") => {
      setToast({ message, kind });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3600);
    },
    []
  );

  // Persist helper (debounced option for 60fps sliders)
  const commitStore = useCallback(
    (updater: (prev: StoreData) => StoreData, debounceMs = 0) => {
      setStore((prev) => {
        const base = prev ?? createInitialStoreData();
        const next = updater(base);
        if (debounceMs > 0) {
          if (saveDebounceRef.current !== null) {
            window.clearTimeout(saveDebounceRef.current);
          }
          saveDebounceRef.current = window.setTimeout(() => {
            saveDebounceRef.current = null;
            void saveClientStore(next);
          }, debounceMs);
        } else {
          void saveClientStore(next);
        }
        return next;
      });
    },
    []
  );

  // Initial load from browser IndexedDB
  useEffect(() => {
    let active = true;
    loadClientStore()
      .then((loaded) => {
        if (!active) return;
        setStore(loaded);
        applyThemeToDocument(
          getThemeByName(loaded.settings.theme, loaded.customThemes)
        );
        applyFontToDocument(loaded.settings.fontFamily);
        if (
          !loaded.settings.hasSeenIntro &&
          !loaded.apeKey &&
          loaded.results.length === 0 &&
          !loaded.publicPreview
        ) {
          setWelcomeOpen(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Apply theme & font whenever settings or customThemes change
  useEffect(() => {
    if (!store) return;
    applyThemeToDocument(
      getThemeByName(store.settings.theme, store.customThemes)
    );
    applyFontToDocument(store.settings.fontFamily);
  }, [store?.settings.theme, store?.settings.fontFamily, store?.customThemes]);

  const handleSync = useCallback(
    async (fullSync = false, overrideApeKey?: string, silent = false) => {
      const activeKey = (overrideApeKey?.trim() || store?.apeKey || "").trim();
      if (!activeKey) {
        if (!silent) {
          showToast(
            "No ApeKey configured. Add your MonkeyType ApeKey in Settings.",
            "error"
          );
          setSettingsOpen(true);
        }
        return;
      }

      setSyncing(true);
      try {
        const existingResults = store?.results ?? [];
        const latestTimestamp =
          !fullSync && existingResults.length > 0
            ? Math.max(...existingResults.map((r) => r.timestamp))
            : undefined;

        const res = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            apeKey: activeKey,
            onOrAfterTimestamp: latestTimestamp,
            fullSync,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (!silent) {
            showToast(data.error || "MonkeyType sync failed", "error");
          }
          return;
        }

        const incoming = (data.results ?? []) as MonkeyTypeResult[];
        const syncedPresets = (data.presets ?? []) as MonkeyTypePreset[];

        let addedCount = 0;
        let totalAfter = 0;

        commitStore((prev) => {
          const deletedSet = new Set(prev.deletedIds);
          const byId = new Map<string, MonkeyTypeResult>();
          for (const r of prev.results) {
            if (!deletedSet.has(r._id)) byId.set(r._id, r);
          }
          for (const r of incoming) {
            if (!r._id || deletedSet.has(r._id)) continue;
            if (!byId.has(r._id)) addedCount++;
            byId.set(r._id, r);
          }
          const merged = Array.from(byId.values()).sort(
            (a, b) => b.timestamp - a.timestamp
          );
          totalAfter = merged.length;

          const importedPresets = prev.presets.filter(
            (p) => p.source === "imported"
          );
          const nextPresets =
            syncedPresets.length > 0
              ? [...syncedPresets, ...importedPresets]
              : prev.presets;

          return {
            ...prev,
            apeKey: activeKey,
            profile: data.profile
              ? { ...(prev.profile ?? { name: "MonkeyType User" }), ...data.profile }
              : prev.profile,
            publicPreview: merged.length > 0 ? null : prev.publicPreview,
            results: merged,
            presets: nextPresets,
            lastSyncAt: Date.now(),
            settings: {
              ...prev.settings,
              demoMode: merged.length > 0 ? false : prev.settings.demoMode,
            },
          };
        });

        if (!silent || addedCount > 0) {
          const presetNote =
            syncedPresets.length > 0
              ? ` · ${syncedPresets.length} preset(s)`
              : "";
          showToast(
            addedCount > 0
              ? `Synced ${addedCount} new test(s)${presetNote}`
              : `Up to date (${totalAfter} tests${presetNote})`
          );
        }
      } catch {
        if (!silent) {
          showToast("Network error while syncing with MonkeyType", "error");
        }
      } finally {
        setSyncing(false);
      }
    },
    [store?.apeKey, store?.results, commitStore, showToast]
  );

  // Background Auto-Sync
  useEffect(() => {
    if (!store || !store.apeKey || store.settings.demoMode) return;
    const mins = store.settings.autoSyncMinutes ?? 5;
    if (mins <= 0) return;

    if (!didInitialAutoSyncRef.current) {
      didInitialAutoSyncRef.current = true;
      const staleMs = 2 * 60 * 1000;
      if (!store.lastSyncAt || Date.now() - store.lastSyncAt > staleMs) {
        void handleSync(false, undefined, true);
      }
    }

    const timer = window.setInterval(() => {
      void handleSync(false, undefined, true);
    }, mins * 60 * 1000);

    return () => window.clearInterval(timer);
  }, [
    store?.apeKey,
    store?.settings.demoMode,
    store?.settings.autoSyncMinutes,
    store?.lastSyncAt,
    handleSync,
  ]);

  const dismissWelcome = useCallback(() => {
    setWelcomeOpen(false);
    commitStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, hasSeenIntro: true },
    }));
  }, [commitStore]);

  const handlePreviewPublicProfile = useCallback(
    async (username: string): Promise<string | null> => {
      try {
        const res = await fetch(
          `/api/compare/${encodeURIComponent(username.trim())}`
        );
        const data = await res.json();
        if (!res.ok) {
          return data.error || `Could not find "${username}" on MonkeyType.`;
        }
        const preview: PublicProfilePreview = {
          name: data.name,
          addedAt: data.addedAt ?? null,
          completedTests: data.completedTests ?? 0,
          timeTyping: data.timeTyping ?? 0,
          streak: data.streak ?? 0,
          maxStreak: data.maxStreak ?? 0,
          bestWpm: data.bestWpm ?? 0,
          timePbs: data.timePbs ?? {},
          wordsPbs: data.wordsPbs ?? {},
          fetchedAt: Date.now(),
        };
        commitStore((prev) => ({
          ...prev,
          publicPreview: preview,
          settings: {
            ...prev.settings,
            demoMode: false,
            hasSeenIntro: true,
          },
        }));
        setActiveTab("overview");
        showToast(`Previewing public profile: ${preview.name}`);
        return null;
      } catch {
        return "Network error while loading MonkeyType profile.";
      }
    },
    [commitStore, showToast]
  );

  const handleExitPublicPreview = useCallback(() => {
    commitStore((prev) => ({
      ...prev,
      publicPreview: null,
      settings: {
        ...prev.settings,
        demoMode: prev.results.length === 0 ? true : prev.settings.demoMode,
      },
    }));
    showToast("Exited public profile preview");
  }, [commitStore, showToast]);

  // Global Keyboard Shortcuts: Esc, 1-4, R, S
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "p"
      ) {
        e.preventDefault();
        setSettingsOpen(false);
        setShareOpen(false);
        setCmdOpen((v) => !v);
        return;
      }

      if (e.key === "Escape") {
        if (confirmReq) return;
        if (welcomeOpen) {
          e.preventDefault();
          dismissWelcome();
          return;
        }
        if (shareOpen) {
          e.preventDefault();
          setShareOpen(false);
          return;
        }
        if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
          return;
        }
        if (cmdOpen) return;

        const target = e.target as HTMLElement | null;
        const isTyping =
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable);

        if (isTyping) {
          target.blur();
          return;
        }

        e.preventDefault();
        setCmdOpen(true);
        return;
      }

      if (cmdOpen || settingsOpen || shareOpen || welcomeOpen || inspectedTest || confirmReq) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isTyping) return;

      const key = e.key.toLowerCase();
      if (key === "1") setActiveTab("overview");
      else if (key === "2") setActiveTab("progress");
      else if (key === "3") setActiveTab("history");
      else if (key === "4") setActiveTab("goals");
      else if (key === "5") setActiveTab("compare");
      else if (key === "r") {
        e.preventDefault();
        void handleSync(false);
      } else if (key === "s") {
        e.preventDefault();
        setShareOpen(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cmdOpen, settingsOpen, shareOpen, welcomeOpen, inspectedTest, confirmReq, handleSync]);

  const updateCustomBackgroundSmooth = useCallback(
    (patch: Partial<CustomBackgroundSettings>) => {
      commitStore(
        (prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            customBackground: {
              ...prev.settings.customBackground,
              ...patch,
            },
          },
        }),
        220
      );
    },
    [commitStore]
  );

  const handleApplyPreset = useCallback(
    (preset: MonkeyTypePreset) => {
      commitStore((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          theme: preset.theme ?? prev.settings.theme,
          fontFamily: preset.fontFamily ?? prev.settings.fontFamily,
          customBackground: preset.customBackground
            ? { ...prev.settings.customBackground, ...preset.customBackground }
            : prev.settings.customBackground,
        },
      }));
      if (preset.modeFilter) setModeFilter(preset.modeFilter);
      showToast(`Applied preset: ${preset.name}`);
    },
    [commitStore, showToast]
  );

  const handleImportPresetJson = useCallback(
    async (name: string, json: string): Promise<boolean> => {
      try {
        const raw = JSON.parse(json) as
          | RawMonkeyTypeConfig
          | { config?: RawMonkeyTypeConfig };
        const parsed =
          "config" in raw && raw.config && typeof raw.config === "object"
            ? raw.config
            : (raw as RawMonkeyTypeConfig);
        const preset = parseMonkeyTypeConfigToPreset(name, parsed, "imported");
        commitStore((prev) => ({
          ...prev,
          presets: [
            preset,
            ...prev.presets.filter(
              (p) => p.name !== preset.name || p.source !== "imported"
            ),
          ],
          settings: {
            ...prev.settings,
            theme: preset.theme ?? prev.settings.theme,
            fontFamily: preset.fontFamily ?? prev.settings.fontFamily,
            customBackground: preset.customBackground
              ? {
                  ...prev.settings.customBackground,
                  ...preset.customBackground,
                }
              : prev.settings.customBackground,
          },
        }));
        if (preset.modeFilter) setModeFilter(preset.modeFilter);
        showToast(`Imported & applied preset: ${preset.name}`);
        return true;
      } catch {
        showToast(
          "Invalid JSON. Copy it from MonkeyType → Settings → Danger Zone → Export Settings.",
          "error"
        );
        return false;
      }
    },
    [commitStore, showToast]
  );

  const handleImportCsvFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = parseMonkeyTypeCsv(text);
        let addedCount = 0;
        commitStore((prev) => {
          const deletedSet = new Set(prev.deletedIds);
          const byId = new Map<string, MonkeyTypeResult>();
          for (const r of prev.results) {
            if (!deletedSet.has(r._id)) byId.set(r._id, r);
          }
          for (const r of parsed) {
            if (deletedSet.has(r._id)) continue;
            if (!byId.has(r._id)) addedCount++;
            byId.set(r._id, r);
          }
          const merged = Array.from(byId.values()).sort(
            (a, b) => b.timestamp - a.timestamp
          );
          return {
            ...prev,
            publicPreview: null,
            results: merged,
            settings: {
              ...prev.settings,
              demoMode: false,
            },
          };
        });
        showToast(`Imported ${addedCount} new test(s) from CSV`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to import CSV",
          "error"
        );
      }
    },
    [commitStore, showToast]
  );

  const handleExportCsv = useCallback(() => {
    if (!store) return;
    const activeResults = store.settings.demoMode
      ? demoData.results.filter((r) => !store.deletedIds.includes(r._id))
      : store.results;
    const csv = exportResultsToCsv(activeResults);
    triggerFileDownload("mtdb-results.csv", csv, "text/csv;charset=utf-8");
    showToast(`Exported ${activeResults.length} tests as CSV`);
  }, [store, demoData.results, showToast]);

  const handleExportBackupJson = useCallback(() => {
    if (!store) return;
    const json = exportFullBackupJson(store);
    triggerFileDownload(
      `mtdb-backup-${new Date().toISOString().slice(0, 10)}.json`,
      json,
      "application/json"
    );
    showToast("Backup JSON downloaded (ApeKey excluded for safety)");
  }, [store, showToast]);

  const handleImportBackupJsonFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Partial<StoreData>;
        if (!Array.isArray(parsed.results)) {
          throw new Error("Invalid mtdb backup file.");
        }
        commitStore((prev) => ({
          ...prev,
          profile: parsed.profile ?? prev.profile,
          publicPreview: (parsed.results?.length ?? 0) > 0 ? null : prev.publicPreview,
          results: parsed.results ?? prev.results,
          deletedIds: Array.isArray(parsed.deletedIds)
            ? parsed.deletedIds
            : prev.deletedIds,
          goals: Array.isArray(parsed.goals) ? parsed.goals : prev.goals,
          presets: Array.isArray(parsed.presets) ? parsed.presets : prev.presets,
          customThemes: Array.isArray(parsed.customThemes)
            ? parsed.customThemes
            : prev.customThemes,
          settings: {
            ...prev.settings,
            ...(parsed.settings ?? {}),
            demoMode: (parsed.results?.length ?? 0) > 0 ? false : prev.settings.demoMode,
          },
        }));
        showToast(`Restored backup (${parsed.results.length} tests)`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Could not restore backup",
          "error"
        );
      }
    },
    [commitStore, showToast]
  );

  const handleDeleteResult = useCallback(
    async (id: string) => {
      commitStore((prev) => ({
        ...prev,
        deletedIds: prev.deletedIds.includes(id)
          ? prev.deletedIds
          : [...prev.deletedIds, id],
        results: prev.results.filter((r) => r._id !== id),
      }));
      showToast("Test permanently hidden from local stats");
    },
    [commitStore, showToast]
  );

  const handleBulkDeleteResults = useCallback(
    async (ids: string[]) => {
      const idSet = new Set(ids);
      commitStore((prev) => {
        const nextDeleted = Array.from(new Set([...prev.deletedIds, ...ids]));
        return {
          ...prev,
          deletedIds: nextDeleted,
          results: prev.results.filter((r) => !idSet.has(r._id)),
        };
      });
      showToast(`Permanently hidden ${ids.length} test(s)`);
    },
    [commitStore, showToast]
  );

  const handleAddGoal = useCallback(
    async (goal: Omit<PersonalGoal, "id" | "createdAt">) => {
      const newGoal: PersonalGoal = {
        ...goal,
        id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      commitStore((prev) => ({
        ...prev,
        goals: [newGoal, ...prev.goals],
      }));
      showToast(`Goal added: ${goal.title}`);
    },
    [commitStore, showToast]
  );

  const handleUpdateGoal = useCallback(
    async (id: string, patch: Omit<PersonalGoal, "id" | "createdAt">) => {
      commitStore((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      }));
      showToast(`Updated goal: ${patch.title}`);
    },
    [commitStore, showToast]
  );

  const handleDeleteGoal = useCallback(
    async (id: string) => {
      commitStore((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== id),
      }));
      showToast("Goal removed");
    },
    [commitStore, showToast]
  );

  const handleBgFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 6 * 1024 * 1024) {
        showToast("Please pick an image smaller than 6 MB", "error");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        if (result) {
          commitStore((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              customBackground: {
                ...prev.settings.customBackground,
                enabled: true,
                source: result,
              },
            },
          }));
          showToast("Custom background updated");
        }
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    },
    [commitStore, showToast]
  );

  // Derive active results & profile (demo vs public preview vs live)
  const isPublicPreview = Boolean(
    store?.publicPreview && !store.settings.demoMode && store.results.length === 0
  );

  const activeResults = useMemo(() => {
    if (!store) return [];
    const deletedSet = new Set(store.deletedIds);
    if (store.settings.demoMode) {
      return demoData.results.filter((r) => !deletedSet.has(r._id));
    }
    return store.results.filter((r) => !deletedSet.has(r._id));
  }, [store, demoData.results]);

  const activeProfile = useMemo(() => {
    if (!store) return null;
    if (store.settings.demoMode) return demoData.profile;
    if (isPublicPreview && store.publicPreview) {
      return {
        name: store.publicPreview.name,
        addedAt: store.publicPreview.addedAt ?? undefined,
        streak: store.publicPreview.streak,
        maxStreak: store.publicPreview.maxStreak,
        typingStats: {
          completedTests: store.publicPreview.completedTests,
          startedTests: store.publicPreview.completedTests,
          timeTyping: store.publicPreview.timeTyping,
        },
      };
    }
    return store.profile ?? null;
  }, [store, demoData.profile, isPublicPreview]);

  const filteredResults = useMemo(() => {
    if (modeFilter === "all") return activeResults;
    const [m, m2] = modeFilter.split(":");
    return activeResults.filter(
      (r) => String(r.mode) === m && String(r.mode2) === m2
    );
  }, [activeResults, modeFilter]);

  const kpis = useMemo(() => {
    if (isPublicPreview && store?.publicPreview) {
      return buildPreviewKpis(store.publicPreview);
    }
    return computeOverviewKpis(filteredResults);
  }, [isPublicPreview, store?.publicPreview, filteredResults]);

  const pbMatrix = useMemo(() => {
    if (isPublicPreview && store?.publicPreview) {
      return buildPreviewPbMatrix(store.publicPreview);
    }
    return computePbMatrix(activeResults);
  }, [isPublicPreview, store?.publicPreview, activeResults]);
  const goalProgress = useMemo(
    () => computeGoalProgress(store?.goals ?? [], activeResults),
    [store?.goals, activeResults]
  );
  const achievements = useMemo(
    () => computeAchievements(activeResults),
    [activeResults]
  );

  const inspectTestById = useCallback(
    (id: string) => {
      const found = activeResults.find((r) => r._id === id);
      if (found) setInspectedTest(found);
    },
    [activeResults]
  );

  const inspectedModeAvg = useMemo(() => {
    if (!inspectedTest) return 0;
    const sameMode = activeResults.filter(
      (r) =>
        String(r.mode) === String(inspectedTest.mode) &&
        String(r.mode2) === String(inspectedTest.mode2)
    );
    if (sameMode.length === 0) return inspectedTest.wpm;
    return sameMode.reduce((s, r) => s + r.wpm, 0) / sameMode.length;
  }, [inspectedTest, activeResults]);

  if (loading || !store) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm font-mono-num text-sub">Loading mtdb...</div>
      </div>
    );
  }

  const activeTheme = getThemeByName(store.settings.theme, store.customThemes);
  const customBg = store.settings.customBackground;
  const hasApeKey = store.apeKey.trim().length > 0;
  const apeKeyPreview =
    store.apeKey.length > 6
      ? `${"•".repeat(8)}${store.apeKey.slice(-4)}`
      : hasApeKey
      ? "••••"
      : "";

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      {/* Custom Background Layer */}
      {customBg.enabled && customBg.source && (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            backgroundImage: `url("${customBg.source}")`,
            backgroundSize: customBg.size === "contain" ? "contain" : "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            filter: `blur(${customBg.blur}px)`,
            opacity: customBg.opacity,
            transform: "scale(1.04)",
            willChange: "filter, opacity",
          }}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleBgFileChange}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Soft Pill Top Navigation Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className="flex items-center gap-3 text-left group transition-transform active:scale-95"
              title="Go to Overview"
            >
              <div
                className="w-9 h-9 rounded-2xl flex items-center justify-center bg-main transition-transform group-hover:scale-105"
                aria-hidden
              >
                <Keyboard className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold font-mono-num tracking-tight group-hover:text-main transition-colors">
                    mtdb
                  </h1>
                  {store.settings.demoMode && (
                    <span
                      className="text-[11px] font-mono-num px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--main-color) 16%, transparent)",
                        color: "var(--main-color)",
                      }}
                    >
                      demo
                    </span>
                  )}
                  {isPublicPreview && (
                    <span
                      className="text-[11px] font-mono-num px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--main-color) 16%, transparent)",
                        color: "var(--main-color)",
                      }}
                    >
                      preview
                    </span>
                  )}
                </div>
                <div className="text-xs text-sub">
                  {store.lastSyncAt && !store.settings.demoMode && !isPublicPreview
                    ? `Synced ${new Date(store.lastSyncAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : isPublicPreview && store.publicPreview
                    ? `Public profile · ${store.publicPreview.name}`
                    : store.settings.demoMode
                    ? "Previewing sample typing data"
                    : "Connect ApeKey to sync"}
                </div>
              </div>
            </button>
          </div>

          <nav className="flex items-center gap-1 p-1.5 rounded-full overflow-x-auto max-w-full surface-card">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap"
                  style={{
                    color: isActive ? "var(--bg-color)" : "var(--sub-color)",
                  }}
                  title={`${tab.label} (shortcut: ${tab.shortcut})`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeTabPill"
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
                    {tab.icon}
                    <span>{tab.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSync(false)}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium surface-card hover:border-[color:var(--main-color)] transition-all active:scale-95 disabled:opacity-50"
              title="Sync latest tests (shortcut: R)"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-main ${
                  syncing ? "animate-spin" : ""
                }`}
              />
              <span className="hidden sm:inline">Sync</span>
            </button>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="p-2 rounded-full text-sub surface-card hover:text-main hover:border-[color:var(--main-color)] transition-all active:scale-95"
              title="Shareable Stats Card PNG (shortcut: S)"
              aria-label="Shareable Stats Card"
            >
              <Share2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-mono-num text-sub surface-card hover:text-[color:var(--text-color)] hover:border-[color:var(--main-color)] transition-all active:scale-95"
              title="Open Command Line (Esc)"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>esc</span>
            </button>

            <button
              type="button"
              onClick={() => setWelcomeOpen(true)}
              className="p-2 rounded-full text-sub surface-card hover:text-main hover:border-[color:var(--main-color)] transition-all active:scale-95"
              title="Setup Guide (ApeKey & CSV)"
              aria-label="Open Setup Guide"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-full text-sub surface-card hover:text-[color:var(--text-color)] hover:border-[color:var(--main-color)] transition-all active:scale-95"
              title="Settings, Presets & Themes"
              aria-label="Open Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Global Mode Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-sub mr-1">Filter:</span>
            {[
              { id: "all", label: "all" },
              { id: "time:15", label: "15s" },
              { id: "time:30", label: "30s" },
              { id: "time:60", label: "60s" },
              { id: "words:25", label: "25w" },
              { id: "words:50", label: "50w" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setModeFilter(f.id)}
                className="relative px-3 py-1 rounded-full text-xs font-mono-num transition-all hover:bg-white/[0.06] active:scale-95"
                style={{
                  color:
                    modeFilter === f.id
                      ? "var(--main-color)"
                      : "var(--sub-color)",
                }}
              >
                {modeFilter === f.id && (
                  <motion.span
                    layoutId="activeFilterPill"
                    transition={{
                      type: "spring",
                      stiffness: 460,
                      damping: 34,
                    }}
                    className="absolute inset-0 rounded-full"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--main-color) 18%, transparent)",
                    }}
                  />
                )}
                <span className="relative z-10">{f.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-sub">
            {(store.settings.demoMode || isPublicPreview) && (
              <button
                type="button"
                onClick={() => setWelcomeOpen(true)}
                className="px-3.5 py-1.5 rounded-full font-semibold transition-all hover:opacity-90 active:scale-95"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--main-color) 16%, transparent)",
                  color: "var(--main-color)",
                }}
              >
                {isPublicPreview ? "Unlock Full History →" : "Connect Account →"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full surface-card hover:border-[color:var(--main-color)] hover:text-[color:var(--text-color)] transition-all active:scale-95 font-mono-num"
              title="Switch theme (Esc)"
            >
              <Palette className="w-3.5 h-3.5 text-main" />
              <span>{activeTheme.label}</span>
            </button>
          </div>
        </div>

        {/* Active View with smooth tab transitions */}
        <main className="pb-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === "overview" && (
                <OverviewSection
                  results={filteredResults}
                  kpis={kpis}
                  pbMatrix={pbMatrix}
                  goalProgress={goalProgress}
                  publicPreview={isPublicPreview ? store.publicPreview : null}
                  onOpenWelcome={() => setWelcomeOpen(true)}
                  onExitPublicPreview={handleExitPublicPreview}
                  onNavigate={setActiveTab}
                  onInspectMode={(nextMode) => {
                    setModeFilter(nextMode);
                    setActiveTab("progress");
                  }}
                  onInspectTestById={inspectTestById}
                />
              )}

              {activeTab === "progress" &&
                (isPublicPreview ? (
                  <section className="surface-card rounded-3xl p-10 text-center space-y-4">
                    <div
                      className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--main-color) 16%, transparent)",
                        color: "var(--main-color)",
                      }}
                    >
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5 max-w-md mx-auto">
                      <h2 className="text-base font-semibold">
                        Progress charts need individual test history
                      </h2>
                      <p className="text-xs text-sub leading-relaxed">
                        You&apos;re currently previewing{" "}
                        <span className="font-mono-num text-[color:var(--text-color)]">
                          {store.publicPreview?.name}
                        </span>
                        &apos;s public profile. Connect an ApeKey or import your
                        MonkeyType CSV to unlock trendlines, stamina analysis,
                        and WPM distributions.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWelcomeOpen(true)}
                      className="px-5 py-2 rounded-full text-xs font-semibold bg-main inline-flex items-center gap-1.5 transition-all active:scale-95"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Connect ApeKey or Import CSV</span>
                    </button>
                  </section>
                ) : (
                  <ProgressSection
                    results={filteredResults}
                    allResults={activeResults}
                    onInspectTestById={inspectTestById}
                  />
                ))}

              {activeTab === "history" &&
                (isPublicPreview ? (
                  <section className="surface-card rounded-3xl p-10 text-center space-y-4">
                    <div
                      className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--main-color) 16%, transparent)",
                        color: "var(--main-color)",
                      }}
                    >
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5 max-w-md mx-auto">
                      <h2 className="text-base font-semibold">
                        Test history requires ApeKey or CSV
                      </h2>
                      <p className="text-xs text-sub leading-relaxed">
                        MonkeyType&apos;s public profile API only returns PBs
                        and totals. Connect an ApeKey or upload your{" "}
                        <span className="font-mono-num text-[color:var(--text-color)]">
                          results.csv
                        </span>{" "}
                        to search, filter, and clean up individual runs.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWelcomeOpen(true)}
                      className="px-5 py-2 rounded-full text-xs font-semibold bg-main inline-flex items-center gap-1.5 transition-all active:scale-95"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Connect ApeKey or Import CSV</span>
                    </button>
                  </section>
                ) : (
                  <HistorySection
                    results={filteredResults}
                    deletedCount={store.deletedIds.length}
                    onDeleteResult={handleDeleteResult}
                    onBulkDeleteResults={handleBulkDeleteResults}
                    onRequestConfirm={setConfirmReq}
                    onInspectTest={setInspectedTest}
                  />
                ))}

              {activeTab === "goals" && (
                <GoalsSection
                  goalProgress={goalProgress}
                  achievements={achievements}
                  onAddGoal={handleAddGoal}
                  onUpdateGoal={handleUpdateGoal}
                  onDeleteGoal={handleDeleteGoal}
                  onRequestConfirm={setConfirmReq}
                />
              )}

              {activeTab === "compare" && (
                <CompareSection
                  profile={activeProfile}
                  kpis={isPublicPreview ? kpis : computeOverviewKpis(activeResults)}
                  results={activeResults}
                  recentUsers={store.settings.recentComparedUsers ?? []}
                  onSaveRecentUser={(username) => {
                    commitStore((prev) => {
                      const existing = prev.settings.recentComparedUsers ?? [];
                      const next = [
                        username,
                        ...existing.filter(
                          (u) => u.toLowerCase() !== username.toLowerCase()
                        ),
                      ].slice(0, 6);
                      return {
                        ...prev,
                        settings: {
                          ...prev.settings,
                          recentComparedUsers: next,
                        },
                      };
                    });
                  }}
                  onRemoveRecentUser={(username) => {
                    commitStore((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        recentComparedUsers: (
                          prev.settings.recentComparedUsers ?? []
                        ).filter((u) => u !== username),
                      },
                    }));
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* MonkeyType Esc Command Line */}
      <CommandLine
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentTheme={store.settings.theme}
        customThemes={store.customThemes}
        favoriteThemes={store.settings.favoriteThemes ?? []}
        onSelectTheme={(name) => {
          commitStore((prev) => ({
            ...prev,
            settings: { ...prev.settings, theme: name },
          }));
          showToast(
            `Theme: ${getThemeByName(name, store.customThemes).label}`
          );
        }}
        currentFont={store.settings.fontFamily}
        onSelectFont={(fontId) => {
          commitStore((prev) => ({
            ...prev,
            settings: { ...prev.settings, fontFamily: fontId },
          }));
          showToast(
            `Font: ${getFontById(fontId).label.replace(" (Default)", "")}`
          );
        }}
        presets={store.presets}
        onApplyPreset={handleApplyPreset}
        modeFilter={modeFilter}
        onSelectModeFilter={setModeFilter}
        demoMode={store.settings.demoMode}
        onToggleDemoMode={() =>
          commitStore((prev) => ({
            ...prev,
            settings: { ...prev.settings, demoMode: !prev.settings.demoMode },
          }))
        }
        onSync={(full) => void handleSync(full)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenShareCard={() => setShareOpen(true)}
        onOpenWelcome={() => setWelcomeOpen(true)}
        customBg={customBg}
        onUpdateCustomBg={updateCustomBackgroundSmooth}
        onTriggerBgUpload={() => fileInputRef.current?.click()}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        hasApeKey={hasApeKey}
        apeKeyPreview={apeKeyPreview}
        settings={store.settings}
        presets={store.presets}
        customThemes={store.customThemes}
        syncing={syncing}
        onSaveApeKeyAndSync={async (key, full) => {
          await handleSync(full, key || undefined);
        }}
        onClearApeKey={() => {
          setConfirmReq({
            title: "Remove MonkeyType ApeKey?",
            description:
              "Automatic syncing will stop until you add a new ApeKey. Your already synced tests stay stored in your browser.",
            confirmLabel: "Remove key",
            onConfirm: () => {
              commitStore((prev) => ({ ...prev, apeKey: "" }));
              showToast("ApeKey removed");
            },
          });
        }}
        onSelectTheme={(name) =>
          commitStore((prev) => ({
            ...prev,
            settings: { ...prev.settings, theme: name },
          }))
        }
        onToggleFavoriteTheme={(name) => {
          commitStore((prev) => {
            const cur = prev.settings.favoriteThemes ?? [];
            const exists = cur.includes(name);
            const next = exists
              ? cur.filter((t) => t !== name)
              : [name, ...cur];
            return {
              ...prev,
              settings: { ...prev.settings, favoriteThemes: next },
            };
          });
        }}
        onSaveCustomTheme={(newTheme) => {
          commitStore((prev) => ({
            ...prev,
            customThemes: [newTheme, ...prev.customThemes],
            settings: { ...prev.settings, theme: newTheme.name },
          }));
          showToast(`Saved custom theme: ${newTheme.label}`);
        }}
        onDeleteCustomTheme={(theme) => {
          setConfirmReq({
            title: `Delete custom theme "${theme.label}"?`,
            description:
              "This removes the custom theme from your browser storage.",
            confirmLabel: "Delete theme",
            onConfirm: () => {
              commitStore((prev) => ({
                ...prev,
                customThemes: prev.customThemes.filter(
                  (t) => t.name !== theme.name
                ),
                settings: {
                  ...prev.settings,
                  theme:
                    prev.settings.theme === theme.name
                      ? "nordic_slate"
                      : prev.settings.theme,
                },
              }));
              showToast(`Deleted theme: ${theme.label}`);
            },
          });
        }}
        onSelectFont={(fontId) =>
          commitStore((prev) => ({
            ...prev,
            settings: { ...prev.settings, fontFamily: fontId },
          }))
        }
        onApplyPreset={handleApplyPreset}
        onDeletePreset={(preset) => {
          setConfirmReq({
            title: `Delete preset "${preset.name}"?`,
            description:
              "This removes the preset from your browser storage. Your current theme and settings stay active.",
            confirmLabel: "Delete preset",
            onConfirm: () => {
              commitStore((prev) => ({
                ...prev,
                presets: prev.presets.filter((p) => p.id !== preset.id),
              }));
              showToast(`Deleted preset: ${preset.name}`);
            },
          });
        }}
        onImportPresetJson={handleImportPresetJson}
        onUpdateCustomBg={updateCustomBackgroundSmooth}
        onClearCustomBg={() => {
          setConfirmReq({
            title: "Remove custom background image?",
            description:
              "This clears your saved background image and returns to the solid theme color.",
            confirmLabel: "Remove image",
            onConfirm: () => {
              commitStore((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  customBackground: {
                    ...prev.settings.customBackground,
                    enabled: false,
                    source: "",
                  },
                },
              }));
              showToast("Custom background removed");
            },
          });
        }}
        onToggleDemoMode={(next) =>
          commitStore((prev) => ({
            ...prev,
            settings: { ...prev.settings, demoMode: next },
          }))
        }
        onChangeAutoSync={(minutes) =>
          commitStore((prev) => ({
            ...prev,
            settings: { ...prev.settings, autoSyncMinutes: minutes },
          }))
        }
        onTriggerBgUpload={() => fileInputRef.current?.click()}
        onImportCsvFile={handleImportCsvFile}
        onExportCsv={handleExportCsv}
        onExportBackupJson={handleExportBackupJson}
        onImportBackupJsonFile={handleImportBackupJsonFile}
      />

      {/* Shareable PNG Stats Card Modal */}
      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        profile={activeProfile}
        kpis={kpis}
        pbMatrix={pbMatrix}
        results={filteredResults}
        theme={activeTheme}
      />

      {/* Global Test Detail Modal (works from Overview, Progress charts, PB Milestones & History) */}
      <TestDetailModal
        test={inspectedTest}
        modeAvgWpm={inspectedModeAvg}
        onClose={() => setInspectedTest(null)}
        onRequestDelete={(test) => {
          setConfirmReq({
            title: `Delete ${Math.round(test.wpm * 10) / 10} WPM test (${getModeLabel(test)})?`,
            description:
              "This test will be permanently hidden from all local charts, stats, and PBs, and ignored on future MonkeyType syncs.",
            confirmLabel: "Delete test",
            onConfirm: async () => {
              await handleDeleteResult(test._id);
              setInspectedTest(null);
            },
          });
        }}
      />

      {/* Welcome / Intro Modal */}
      <WelcomeModal
        open={welcomeOpen}
        syncing={syncing}
        onClose={dismissWelcome}
        onConnectApeKey={async (key) => {
          await handleSync(false, key);
        }}
        onImportCsvFile={handleImportCsvFile}
        onPreviewUsername={handlePreviewPublicProfile}
      />

      {/* Floating Corner Pill: Share your stats! */}
      <motion.button
        type="button"
        whileHover={{ y: -2, scale: 1.02 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setShareOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold shadow-xl cursor-pointer surface-elevated hover:border-[color:var(--main-color)] transition-colors"
        title="Export Shareable Stats Card PNG (shortcut: S)"
      >
        <Share2 className="w-3.5 h-3.5 text-main" />
        <span>Share your stats!</span>
      </motion.button>

      {/* Global Confirm Delete Modal */}
      <ConfirmModal
        request={confirmReq}
        onClose={() => setConfirmReq(null)}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.message}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="fixed bottom-16 right-5 z-[60] px-4 py-2.5 rounded-full text-xs font-mono-num shadow-xl border"
            style={{
              backgroundColor: "var(--sub-alt-color)",
              borderColor:
                toast.kind === "error"
                  ? "var(--error-color)"
                  : "var(--main-color)",
              color:
                toast.kind === "error"
                  ? "var(--error-color)"
                  : "var(--text-color)",
            }}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
