"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  Compass,
  Filter,
  HelpCircle,
  History,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  Palette,
  RefreshCw,
  Search,
  Share2,
  Target,
  TrendingUp,
  Type,
  Users,
} from "lucide-react";
import {
  applyThemeToDocument,
  getAllThemes,
  getThemeByName,
} from "@/lib/themes";
import {
  MONKEYTYPE_FONTS,
  applyFontToDocument,
  getFontById,
} from "@/lib/fonts";
import type {
  CustomBackgroundSettings,
  MonkeyTypePreset,
  ThemeDefinition,
} from "@/types/mtdb";

export type DashboardTab =
  | "overview"
  | "progress"
  | "history"
  | "goals"
  | "compare";

type SubMenu = "root" | "theme" | "font" | "preset" | "background" | "mode";

interface CommandItem {
  id: string;
  group?: string;
  label: string;
  searchText: string;
  hint?: string;
  icon?: React.ReactNode;
  active?: boolean;
  themePreview?: ThemeDefinition;
  fontPreview?: string;
  hasChildren?: boolean;
  action: () => void;
}

interface CommandLineProps {
  open: boolean;
  onClose: () => void;
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  currentTheme: string;
  customThemes: ThemeDefinition[];
  favoriteThemes: string[];
  onSelectTheme: (themeName: string) => void;
  currentFont: string;
  onSelectFont: (fontId: string) => void;
  presets: MonkeyTypePreset[];
  onApplyPreset: (preset: MonkeyTypePreset) => void;
  modeFilter: string;
  onSelectModeFilter: (mode: string) => void;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onSync: (fullSync?: boolean) => void;
  onOpenSettings: () => void;
  onOpenShareCard: () => void;
  onOpenWelcome: () => void;
  customBg: CustomBackgroundSettings;
  onUpdateCustomBg: (patch: Partial<CustomBackgroundSettings>) => void;
  onTriggerBgUpload: () => void;
}

function matchesAllTokens(haystack: string, query: string): number {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 1;
  const lower = haystack.toLowerCase();
  let score = 0;
  for (const tok of tokens) {
    const idx = lower.indexOf(tok);
    if (idx === -1) return 0;
    // Prefer prefix matches and tighter matches
    score += idx === 0 ? 10 : idx < 10 ? 5 : 2;
  }
  return score;
}

export function CommandLine({
  open,
  onClose,
  activeTab,
  onSelectTab,
  currentTheme,
  customThemes,
  favoriteThemes,
  onSelectTheme,
  currentFont,
  onSelectFont,
  presets,
  onApplyPreset,
  modeFilter,
  onSelectModeFilter,
  demoMode,
  onToggleDemoMode,
  onSync,
  onOpenSettings,
  onOpenShareCard,
  onOpenWelcome,
  customBg,
  onUpdateCustomBg,
  onTriggerBgUpload,
}: CommandLineProps) {
  const [menu, setMenu] = useState<SubMenu>("root");
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const savedThemeRef = useRef<string>(currentTheme);
  const savedFontRef = useRef<string>(currentFont);

  const allThemes = useMemo(() => {
    const favSet = new Set(favoriteThemes);
    return [...getAllThemes(customThemes)].sort((a, b) => {
      const aFav = favSet.has(a.name) ? 0 : 1;
      const bFav = favSet.has(b.name) ? 0 : 1;
      return aFav - bFav;
    });
  }, [customThemes, favoriteThemes]);

  useEffect(() => {
    if (open) {
      savedThemeRef.current = currentTheme;
      savedFontRef.current = currentFont;
      setMenu("root");
      setQuery("");
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      applyThemeToDocument(getThemeByName(savedThemeRef.current, customThemes));
      applyFontToDocument(savedFontRef.current);
    }
  }, [open, currentTheme, currentFont, customThemes]);

  const themeCommands: CommandItem[] = useMemo(() => {
    const favSet = new Set(favoriteThemes);
    return allThemes.map((t) => {
      const isFav = favSet.has(t.name);
      return {
        id: `theme-${t.name}`,
        group: "Theme",
        label: isFav ? `★ ${t.label}` : t.label,
        searchText: `theme ${t.label} ${t.name}${t.isCustom ? " custom" : ""}${isFav ? " favorite pinned star" : ""}`,
        hint:
          t.name === currentTheme
            ? "active"
            : isFav
            ? "pinned"
            : t.isCustom
            ? "custom"
            : undefined,
        active: t.name === currentTheme,
        themePreview: t,
        action: () => {
          savedThemeRef.current = t.name;
          onSelectTheme(t.name);
          onClose();
        },
      };
    });
  }, [allThemes, favoriteThemes, currentTheme, onSelectTheme, onClose]);

  const fontCommands: CommandItem[] = useMemo(
    () =>
      MONKEYTYPE_FONTS.map((f) => ({
        id: `font-${f.id}`,
        group: "Font",
        label: f.label,
        searchText: `font family ${f.label} ${f.id}`,
        hint: f.id === currentFont ? "active" : undefined,
        active: f.id === currentFont,
        fontPreview: f.id,
        action: () => {
          savedFontRef.current = f.id;
          onSelectFont(f.id);
          onClose();
        },
      })),
    [currentFont, onSelectFont, onClose]
  );

  const presetCommands: CommandItem[] = useMemo(
    () =>
      presets.map((p) => ({
        id: `preset-${p.id}`,
        group: "Preset",
        label: p.name,
        searchText: `preset ${p.name} ${p.theme ?? ""} ${p.source}`,
        hint: p.theme ? p.theme.replace(/_/g, " ") : p.source,
        icon: <Layers className="w-3.5 h-3.5" />,
        action: () => {
          if (p.theme) savedThemeRef.current = p.theme;
          if (p.fontFamily) savedFontRef.current = p.fontFamily;
          onApplyPreset(p);
          onClose();
        },
      })),
    [presets, onApplyPreset, onClose]
  );

  const backgroundCommands: CommandItem[] = useMemo(
    () => [
      {
        id: "bg-upload",
        group: "Background",
        label: "Upload image from computer...",
        searchText: "custom background image upload picture wallpaper",
        icon: <ImageIcon className="w-3.5 h-3.5" />,
        action: () => {
          onClose();
          onTriggerBgUpload();
        },
      },
      {
        id: "bg-toggle",
        group: "Background",
        label: customBg.enabled ? "Hide custom background" : "Show custom background",
        searchText: "custom background toggle hide show off on",
        hint: customBg.source ? (customBg.enabled ? "on" : "off") : "no image",
        action: () => {
          onUpdateCustomBg({ enabled: !customBg.enabled });
          onClose();
        },
      },
      {
        id: "bg-blur-0",
        group: "Background",
        label: "Blur: None (0px)",
        searchText: "custom background blur 0 none sharp",
        active: customBg.blur === 0,
        action: () => onUpdateCustomBg({ blur: 0, enabled: true }),
      },
      {
        id: "bg-blur-6",
        group: "Background",
        label: "Blur: Soft (6px)",
        searchText: "custom background blur 6 soft",
        active: customBg.blur === 6,
        action: () => onUpdateCustomBg({ blur: 6, enabled: true }),
      },
      {
        id: "bg-blur-14",
        group: "Background",
        label: "Blur: Heavy (14px)",
        searchText: "custom background blur 14 heavy",
        active: customBg.blur === 14,
        action: () => onUpdateCustomBg({ blur: 14, enabled: true }),
      },
      {
        id: "bg-op-15",
        group: "Background",
        label: "Opacity: Subtle (15%)",
        searchText: "custom background opacity 15 subtle dim",
        action: () => onUpdateCustomBg({ opacity: 0.15, enabled: true }),
      },
      {
        id: "bg-op-30",
        group: "Background",
        label: "Opacity: Balanced (30%)",
        searchText: "custom background opacity 30 balanced",
        action: () => onUpdateCustomBg({ opacity: 0.3, enabled: true }),
      },
      {
        id: "bg-op-55",
        group: "Background",
        label: "Opacity: Vivid (55%)",
        searchText: "custom background opacity 55 bright vivid",
        action: () => onUpdateCustomBg({ opacity: 0.55, enabled: true }),
      },
      {
        id: "bg-clear",
        group: "Background",
        label: "Remove custom background",
        searchText: "custom background remove clear delete",
        action: () => {
          onUpdateCustomBg({ enabled: false, source: "" });
          onClose();
        },
      },
    ],
    [customBg, onClose, onTriggerBgUpload, onUpdateCustomBg]
  );

  const modeCommands: CommandItem[] = useMemo(() => {
    const modes = [
      { id: "all", label: "All modes" },
      { id: "time:15", label: "Time 15s" },
      { id: "time:30", label: "Time 30s" },
      { id: "time:60", label: "Time 60s" },
      { id: "time:120", label: "Time 120s" },
      { id: "words:10", label: "Words 10" },
      { id: "words:25", label: "Words 25" },
      { id: "words:50", label: "Words 50" },
      { id: "words:100", label: "Words 100" },
    ];
    return modes.map((m) => ({
      id: `mode-${m.id}`,
      group: "Mode",
      label: m.label,
      searchText: `mode filter ${m.label} ${m.id}`,
      active: modeFilter === m.id,
      hint: modeFilter === m.id ? "active" : undefined,
      action: () => {
        onSelectModeFilter(m.id);
        onClose();
      },
    }));
  }, [modeFilter, onSelectModeFilter, onClose]);

  const directActionCommands: CommandItem[] = useMemo(
    () => [
      {
        id: "cmd-sync",
        label: "Sync from MonkeyType",
        searchText: "sync refresh fetch monkeytype tests",
        hint: "latest tests",
        icon: <RefreshCw className="w-3.5 h-3.5" />,
        action: () => {
          onClose();
          onSync(false);
        },
      },
      {
        id: "cmd-full-sync",
        label: "Full sync from MonkeyType",
        searchText: "full sync all history monkeytype",
        hint: "all history",
        icon: <RefreshCw className="w-3.5 h-3.5" />,
        action: () => {
          onClose();
          onSync(true);
        },
      },
      {
        id: "cmd-tab-overview",
        label: "Overview",
        searchText: "go to overview home dashboard pb matrix",
        active: activeTab === "overview",
        icon: <LayoutDashboard className="w-3.5 h-3.5" />,
        action: () => {
          onSelectTab("overview");
          onClose();
        },
      },
      {
        id: "cmd-tab-progress",
        label: "Progress & Learning Curve",
        searchText: "go to progress charts learning curve trend",
        active: activeTab === "progress",
        icon: <TrendingUp className="w-3.5 h-3.5" />,
        action: () => {
          onSelectTab("progress");
          onClose();
        },
      },
      {
        id: "cmd-share-card",
        label: "Export Shareable Stats Card (PNG)",
        searchText: "share card export png discord image stats",
        hint: "shortcut: s",
        icon: <Share2 className="w-3.5 h-3.5" />,
        action: () => {
          onClose();
          onOpenShareCard();
        },
      },
      {
        id: "cmd-tab-history",
        label: "Test History",
        searchText: "go to history tests delete outliers",
        active: activeTab === "history",
        icon: <History className="w-3.5 h-3.5" />,
        action: () => {
          onSelectTab("history");
          onClose();
        },
      },
      {
        id: "cmd-tab-goals",
        label: "Goals & Badges",
        searchText: "go to goals targets wpm tracker badges achievements",
        active: activeTab === "goals",
        icon: <Target className="w-3.5 h-3.5" />,
        action: () => {
          onSelectTab("goals");
          onClose();
        },
      },
      {
        id: "cmd-tab-compare",
        label: "Compare with Friend",
        searchText: "go to compare friend profile username head to head",
        active: activeTab === "compare",
        icon: <Users className="w-3.5 h-3.5" />,
        action: () => {
          onSelectTab("compare");
          onClose();
        },
      },
      {
        id: "cmd-demo",
        label: demoMode ? "Switch to Live Account Data" : "Switch to Demo Mode",
        searchText: "demo mode live account sample data toggle",
        hint: demoMode ? "demo on" : "live",
        icon: <Compass className="w-3.5 h-3.5" />,
        action: () => {
          onToggleDemoMode();
          onClose();
        },
      },
      {
        id: "cmd-settings",
        label: "Settings, Presets & ApeKey",
        searchText: "settings apekey api key import preset json",
        icon: <KeyRound className="w-3.5 h-3.5" />,
        action: () => {
          onClose();
          onOpenSettings();
        },
      },
      {
        id: "cmd-welcome",
        label: "Setup Guide (ApeKey & CSV)",
        searchText: "help intro welcome setup guide apekey csv tutorial",
        icon: <HelpCircle className="w-3.5 h-3.5" />,
        action: () => {
          onClose();
          onOpenWelcome();
        },
      },
    ],
    [
      activeTab,
      demoMode,
      onClose,
      onSync,
      onSelectTab,
      onToggleDemoMode,
      onOpenSettings,
      onOpenShareCard,
      onOpenWelcome,
    ]
  );

  const rootMenuCommands: CommandItem[] = useMemo(
    () => [
      {
        id: "cat-theme",
        label: "Theme...",
        searchText: "theme",
        hint: getThemeByName(currentTheme, customThemes).label,
        icon: <Palette className="w-3.5 h-3.5" />,
        hasChildren: true,
        action: () => {
          setMenu("theme");
          setQuery("");
          setSelectedIndex(0);
        },
      },
      {
        id: "cat-font",
        label: "Font family...",
        searchText: "font family",
        hint: getFontById(currentFont).label.replace(" (Default)", ""),
        icon: <Type className="w-3.5 h-3.5" />,
        hasChildren: true,
        action: () => {
          setMenu("font");
          setQuery("");
          setSelectedIndex(0);
        },
      },
      {
        id: "cat-preset",
        label: "Preset...",
        searchText: "preset",
        hint:
          presets.length > 0
            ? `${presets.length} available`
            : "import in settings",
        icon: <Layers className="w-3.5 h-3.5" />,
        hasChildren: presets.length > 0,
        action: () => {
          if (presets.length === 0) {
            onClose();
            onOpenSettings();
          } else {
            setMenu("preset");
            setQuery("");
            setSelectedIndex(0);
          }
        },
      },
      {
        id: "cat-bg",
        label: "Custom background...",
        searchText: "custom background",
        hint: customBg.enabled && customBg.source ? "on" : "off",
        icon: <ImageIcon className="w-3.5 h-3.5" />,
        hasChildren: true,
        action: () => {
          setMenu("background");
          setQuery("");
          setSelectedIndex(0);
        },
      },
      {
        id: "cat-mode",
        label: "Mode filter...",
        searchText: "mode filter",
        hint: modeFilter === "all" ? "all" : modeFilter.replace(":", " "),
        icon: <Filter className="w-3.5 h-3.5" />,
        hasChildren: true,
        action: () => {
          setMenu("mode");
          setQuery("");
          setSelectedIndex(0);
        },
      },
      ...directActionCommands,
    ],
    [
      currentTheme,
      currentFont,
      presets.length,
      customBg,
      modeFilter,
      directActionCommands,
      onClose,
      onOpenSettings,
      onOpenShareCard,
      onOpenWelcome,
    ]
  );

  // MonkeyType Single-List behavior:
  // - In a submenu: search inside that submenu
  // - At root with empty query: show clean top-level menu
  // - At root with ANY text typed: flatten & search across EVERYTHING immediately!
  const filtered = useMemo(() => {
    const q = query.trim();

    if (menu === "theme") {
      if (!q) return themeCommands;
      return themeCommands
        .map((item) => ({ item, score: matchesAllTokens(item.searchText, q) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.item);
    }
    if (menu === "font") {
      if (!q) return fontCommands;
      return fontCommands.filter((i) => matchesAllTokens(i.searchText, q) > 0);
    }
    if (menu === "preset") {
      if (!q) return presetCommands;
      return presetCommands.filter((i) => matchesAllTokens(i.searchText, q) > 0);
    }
    if (menu === "background") {
      if (!q) return backgroundCommands;
      return backgroundCommands.filter(
        (i) => matchesAllTokens(i.searchText, q) > 0
      );
    }
    if (menu === "mode") {
      if (!q) return modeCommands;
      return modeCommands.filter((i) => matchesAllTokens(i.searchText, q) > 0);
    }

    // Root menu
    if (!q) return rootMenuCommands;

    // Single-list instant search across all commands, themes, fonts, presets, modes, background
    const allFlat: CommandItem[] = [
      ...directActionCommands,
      ...presetCommands,
      ...fontCommands,
      ...modeCommands,
      ...backgroundCommands,
      ...themeCommands,
    ];

    return allFlat
      .map((item) => ({ item, score: matchesAllTokens(item.searchText, q) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 60)
      .map((x) => x.item);
  }, [
    menu,
    query,
    rootMenuCommands,
    directActionCommands,
    themeCommands,
    fontCommands,
    presetCommands,
    backgroundCommands,
    modeCommands,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, menu]);

  // Instant live preview for highlighted Theme OR Font — works BOTH in submenu AND in flat single-list search!
  useEffect(() => {
    if (!open) return;
    const item = filtered[selectedIndex];
    if (item?.themePreview) {
      applyThemeToDocument(item.themePreview);
    } else {
      applyThemeToDocument(getThemeByName(savedThemeRef.current, customThemes));
    }

    if (item?.fontPreview) {
      applyFontToDocument(item.fontPreview);
    } else {
      applyFontToDocument(savedFontRef.current);
    }
  }, [open, selectedIndex, filtered]);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>(
      `[data-cmd-idx="${selectedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const revertPreviews = () => {
    applyThemeToDocument(getThemeByName(savedThemeRef.current, customThemes));
    applyFontToDocument(savedFontRef.current);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      revertPreviews();
      if (menu !== "root") {
        setMenu("root");
        setQuery("");
        setSelectedIndex(0);
      } else {
        onClose();
      }
      return;
    }

    if (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length > 0 ? (prev + 1) % filtered.length : 0
      );
      return;
    }

    if (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length > 0
          ? (prev - 1 + filtered.length) % filtered.length
          : 0
      );
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[selectedIndex];
      item?.action();
      return;
    }

    if (e.key === "Backspace" && query === "" && menu !== "root") {
      e.preventDefault();
      revertPreviews();
      setMenu("root");
      setSelectedIndex(0);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cmd-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.52)" }}
          onClick={() => {
            revertPreviews();
            onClose();
          }}
        >
          <motion.div
            key="cmd-panel"
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ type: "spring", stiffness: 460, damping: 34 }}
            className="w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl border"
            style={{
              backgroundColor: "var(--bg-color)",
              borderColor:
                "color-mix(in srgb, var(--sub-color) 24%, transparent)",
            }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
          >
        {/* Clean MonkeyType-style Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b">
          {menu !== "root" ? (
            <button
              type="button"
              onClick={() => {
                revertPreviews();
                setMenu("root");
                setQuery("");
              }}
              className="text-sub hover:text-main transition-colors"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <Search className="w-4 h-4 text-sub shrink-0" />
          )}

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              menu === "root"
                ? "Type to search themes, fonts, presets, or commands..."
                : `Search ${menu}...`
            }
            className="w-full bg-transparent outline-none text-sm font-mono-num placeholder:opacity-50"
            style={{ color: "var(--text-color)" }}
          />
        </div>

        {/* Fluid Single-List Results */}
        <div
          ref={listRef}
          className="max-h-[56vh] overflow-y-auto p-1.5 space-y-0.5"
          role="listbox"
        >
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-sub font-mono-num">
              Nothing found
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-cmd-idx={idx}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => item.action()}
                  className="w-full flex items-center justify-between gap-3 px-3.5 py-2 rounded-2xl text-left text-sm transition-colors duration-75"
                  style={{
                    backgroundColor: isSelected
                      ? "var(--text-color)"
                      : "transparent",
                    color: isSelected
                      ? "var(--bg-color)"
                      : "var(--sub-color)",
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.icon && (
                      <span
                        className="shrink-0"
                        style={{
                          color: isSelected
                            ? "var(--bg-color)"
                            : "var(--sub-color)",
                        }}
                      >
                        {item.icon}
                      </span>
                    )}
                    {item.group && menu === "root" && query.trim() !== "" && (
                      <span
                        className="text-xs font-mono-num opacity-70 shrink-0"
                        style={{
                          color: isSelected
                            ? "var(--bg-color)"
                            : "var(--sub-color)",
                        }}
                      >
                        {item.group} &gt;
                      </span>
                    )}
                    <span
                      className="truncate font-mono-num"
                      style={{
                        color: isSelected
                          ? "var(--bg-color)"
                          : "var(--text-color)",
                      }}
                    >
                      {item.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.themePreview && (
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: item.themePreview.bgColor,
                          border: "1px solid rgba(255,255,255,0.12)",
                        }}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.themePreview.mainColor }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.themePreview.subColor }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.themePreview.textColor }}
                        />
                      </span>
                    )}
                    {item.hint && (
                      <span
                        className="text-xs font-mono-num"
                        style={{
                          color: isSelected
                            ? "var(--bg-color)"
                            : "var(--sub-color)",
                          opacity: isSelected ? 0.8 : 0.9,
                        }}
                      >
                        {item.hint}
                      </span>
                    )}
                    {item.hasChildren && (
                      <ChevronRight
                        className="w-3.5 h-3.5"
                        style={{
                          color: isSelected
                            ? "var(--bg-color)"
                            : "var(--sub-color)",
                        }}
                      />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
