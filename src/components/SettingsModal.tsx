"use client";

import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Type,
  Upload,
  X,
} from "lucide-react";
import {
  applyThemeToDocument,
  getAllThemes,
  getThemeByName,
} from "@/lib/themes";
import { MONKEYTYPE_FONTS } from "@/lib/fonts";
import type {
  AppSettings,
  CustomBackgroundSettings,
  MonkeyTypePreset,
  ThemeDefinition,
} from "@/types/mtdb";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  hasApeKey: boolean;
  apeKeyPreview: string;
  settings: AppSettings;
  presets: MonkeyTypePreset[];
  customThemes: ThemeDefinition[];
  syncing: boolean;
  onSaveApeKeyAndSync: (apeKey: string, fullSync?: boolean) => Promise<void>;
  onClearApeKey: () => void;
  onSelectTheme: (themeName: string) => void;
  onToggleFavoriteTheme: (themeName: string) => void;
  onSaveCustomTheme: (theme: ThemeDefinition) => void;
  onDeleteCustomTheme: (theme: ThemeDefinition) => void;
  onSelectFont: (fontId: string) => void;
  onApplyPreset: (preset: MonkeyTypePreset) => void;
  onDeletePreset: (preset: MonkeyTypePreset) => void;
  onImportPresetJson: (name: string, json: string) => Promise<boolean>;
  onUpdateCustomBg: (patch: Partial<CustomBackgroundSettings>) => void;
  onClearCustomBg: () => void;
  onToggleDemoMode: (next: boolean) => void;
  onChangeAutoSync: (minutes: number) => void;
  onTriggerBgUpload: () => void;
  onImportCsvFile: (file: File) => Promise<void>;
  onExportCsv: () => void;
  onExportBackupJson: () => void;
  onImportBackupJsonFile: (file: File) => Promise<void>;
}

const COLOR_FIELDS: Array<{
  key: keyof Pick<
    ThemeDefinition,
    "bgColor" | "subAltColor" | "mainColor" | "subColor" | "textColor" | "errorColor"
  >;
  label: string;
}> = [
  { key: "bgColor", label: "Background" },
  { key: "subAltColor", label: "Card Surface" },
  { key: "mainColor", label: "Accent (Main)" },
  { key: "subColor", label: "Muted (Sub)" },
  { key: "textColor", label: "Text" },
  { key: "errorColor", label: "Error" },
];

export function SettingsModal({
  open,
  onClose,
  hasApeKey,
  apeKeyPreview,
  settings,
  presets,
  customThemes,
  syncing,
  onSaveApeKeyAndSync,
  onClearApeKey,
  onSelectTheme,
  onToggleFavoriteTheme,
  onSaveCustomTheme,
  onDeleteCustomTheme,
  onSelectFont,
  onApplyPreset,
  onDeletePreset,
  onImportPresetJson,
  onUpdateCustomBg,
  onClearCustomBg,
  onToggleDemoMode,
  onChangeAutoSync,
  onTriggerBgUpload,
  onImportCsvFile,
  onExportCsv,
  onExportBackupJson,
  onImportBackupJsonFile,
}: SettingsModalProps) {
  const [apeKeyInput, setApeKeyInput] = useState("");
  const [bgUrlInput, setBgUrlInput] = useState(
    settings.customBackground.source.startsWith("http")
      ? settings.customBackground.source
      : ""
  );
  const [themeQuery, setThemeQuery] = useState("");
  const [showJsonImport, setShowJsonImport] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetJson, setPresetJson] = useState("");
  const [importing, setImporting] = useState(false);

  // Custom Theme Editor state
  const [showThemeEditor, setShowThemeEditor] = useState(false);
  const [draftLabel, setDraftLabel] = useState("My Custom Theme");
  const [draftColors, setDraftColors] = useState(() => {
    const cur = getThemeByName(settings.theme, customThemes);
    return {
      bgColor: cur.bgColor,
      subAltColor: cur.subAltColor,
      mainColor: cur.mainColor,
      subColor: cur.subColor,
      textColor: cur.textColor,
      errorColor: cur.errorColor,
    };
  });

  const csvInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const allThemes = useMemo(
    () => getAllThemes(customThemes),
    [customThemes]
  );

  const favoriteSet = useMemo(
    () => new Set(settings.favoriteThemes ?? []),
    [settings.favoriteThemes]
  );

  const filteredThemes = useMemo(() => {
    const q = themeQuery.trim().toLowerCase();
    const list = q
      ? allThemes.filter(
          (t) => t.label.toLowerCase().includes(q) || t.name.includes(q)
        )
      : allThemes;
    // Pin favorite themes at the very top
    return [...list].sort((a, b) => {
      const aFav = favoriteSet.has(a.name) ? 0 : 1;
      const bFav = favoriteSet.has(b.name) ? 0 : 1;
      return aFav - bFav;
    });
  }, [allThemes, themeQuery, favoriteSet]);

  const handleOpenThemeEditor = () => {
    if (!showThemeEditor) {
      const cur = getThemeByName(settings.theme, customThemes);
      setDraftColors({
        bgColor: cur.bgColor,
        subAltColor: cur.subAltColor,
        mainColor: cur.mainColor,
        subColor: cur.subColor,
        textColor: cur.textColor,
        errorColor: cur.errorColor,
      });
    } else {
      applyThemeToDocument(getThemeByName(settings.theme, customThemes));
    }
    setShowThemeEditor((v) => !v);
  };

  const handleDraftColorChange = (
    key: keyof typeof draftColors,
    val: string
  ) => {
    const next = { ...draftColors, [key]: val };
    setDraftColors(next);
    applyThemeToDocument({
      name: "draft_preview",
      label: draftLabel,
      ...next,
    });
  };

  const handleSaveDraftTheme = () => {
    const cleanLabel = draftLabel.trim() || "Custom Theme";
    const slug =
      "custom_" +
      cleanLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "") +
      "_" +
      Date.now().toString(36).slice(-3);

    const newTheme: ThemeDefinition = {
      name: slug,
      label: cleanLabel,
      ...draftColors,
      isCustom: true,
    };
    onSaveCustomTheme(newTheme);
    setShowThemeEditor(false);
  };

  const handleCloseModal = () => {
    if (showThemeEditor) {
      applyThemeToDocument(getThemeByName(settings.theme, customThemes));
      setShowThemeEditor(false);
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="settings-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.58)" }}
          onClick={handleCloseModal}
        >
          <motion.div
            key="settings-panel"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}
            className="surface-elevated w-full max-w-2xl max-h-[88vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Hidden file inputs for CSV & Backup JSON */}
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void onImportCsvFile(file);
                e.target.value = "";
              }}
            />
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void onImportBackupJsonFile(file);
                e.target.value = "";
              }}
            />

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
              <div>
                <h2 className="text-base font-semibold">Settings</h2>
                <p className="text-xs text-sub">
                  Stored privately in your browser (IndexedDB) · press Esc
                  anytime for Command Line
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="p-2 rounded-full text-sub hover:text-[color:var(--text-color)] hover:bg-white/[0.06] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Single continuous scroll area for all settings + all themes */}
            <div className="overflow-y-auto p-6 space-y-6">
              {/* MonkeyType ApeKey Section */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <KeyRound className="w-4 h-4 text-main" />
                    <span>MonkeyType ApeKey</span>
                  </div>
                  {hasApeKey && (
                    <span className="text-xs font-mono-num text-main">
                      Saved ({apeKeyPreview})
                    </span>
                  )}
                </div>

                <p className="text-xs text-sub leading-relaxed">
                  Generate an active ApeKey in MonkeyType under{" "}
                  <span className="font-mono-num text-[color:var(--text-color)]">
                    Settings → Account → Ape Keys
                  </span>{" "}
                  and make sure its toggle is switched on. Sync also pulls your
                  MonkeyType presets automatically.
                </p>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="password"
                    value={apeKeyInput}
                    onChange={(e) => setApeKeyInput(e.target.value)}
                    placeholder={
                      hasApeKey
                        ? "Enter a new ApeKey to replace current..."
                        : "Paste your MonkeyType ApeKey..."
                    }
                    className="flex-1 px-4 py-2 rounded-full text-sm font-mono-num border outline-none"
                    style={{
                      backgroundColor: "var(--bg-color)",
                      color: "var(--text-color)",
                    }}
                  />
                  <button
                    type="button"
                    disabled={syncing || (!apeKeyInput.trim() && !hasApeKey)}
                    onClick={async () => {
                      await onSaveApeKeyAndSync(apeKeyInput.trim(), false);
                      setApeKeyInput("");
                    }}
                    className="px-5 py-2 rounded-full text-sm font-semibold bg-main inline-flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`}
                    />
                    <span>
                      {apeKeyInput.trim() ? "Save & Sync" : "Sync now"}
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-sub cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.demoMode}
                      onChange={(e) => onToggleDemoMode(e.target.checked)}
                      className="accent-[color:var(--main-color)]"
                    />
                    <span>Show Demo Data (preview without ApeKey)</span>
                  </label>

                  {hasApeKey && (
                    <button
                      type="button"
                      onClick={onClearApeKey}
                      className="px-3 py-1 rounded-full text-xs text-err inline-flex items-center gap-1 transition-all active:scale-95"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--error-color) 14%, transparent)",
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove key</span>
                    </button>
                  )}
                </div>

                {/* Auto-Sync interval */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span className="text-xs text-sub">
                    Background auto-sync interval
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[
                      { val: 0, label: "Off" },
                      { val: 2, label: "2m" },
                      { val: 5, label: "5m" },
                      { val: 15, label: "15m" },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => onChangeAutoSync(opt.val)}
                        className="px-3 py-1 rounded-full text-xs font-mono-num transition-all active:scale-95"
                        style={{
                          backgroundColor:
                            settings.autoSyncMinutes === opt.val
                              ? "var(--main-color)"
                              : "var(--bg-color)",
                          color:
                            settings.autoSyncMinutes === opt.val
                              ? "var(--bg-color)"
                              : "var(--sub-color)",
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <hr />

              {/* Data: CSV Import & Backup Export (#6) */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Database className="w-4 h-4 text-main" />
                  <span>CSV Import & Backup</span>
                </div>
                <p className="text-xs text-sub leading-relaxed">
                  Import your full MonkeyType CSV export (great for tests older
                  than the 1,000-test API limit), or export/restore a backup of
                  all your local stats, goals, presets, and custom themes.
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => csvInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-full text-xs font-medium border hover:border-[color:var(--main-color)] inline-flex items-center gap-1.5 transition-all active:scale-95"
                    style={{ backgroundColor: "var(--bg-color)" }}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-main" />
                    <span>Import MonkeyType CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={onExportCsv}
                    className="px-3.5 py-2 rounded-full text-xs font-medium border hover:border-[color:var(--main-color)] inline-flex items-center gap-1.5 transition-all active:scale-95"
                    style={{ backgroundColor: "var(--bg-color)" }}
                  >
                    <Download className="w-3.5 h-3.5 text-main" />
                    <span>Export CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={onExportBackupJson}
                    className="px-3.5 py-2 rounded-full text-xs font-medium border hover:border-[color:var(--main-color)] inline-flex items-center gap-1.5 transition-all active:scale-95"
                    style={{ backgroundColor: "var(--bg-color)" }}
                  >
                    <Download className="w-3.5 h-3.5 text-main" />
                    <span>Export Backup (JSON)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-full text-xs font-medium border hover:border-[color:var(--main-color)] inline-flex items-center gap-1.5 transition-all active:scale-95"
                    style={{ backgroundColor: "var(--bg-color)" }}
                  >
                    <Upload className="w-3.5 h-3.5 text-main" />
                    <span>Restore Backup</span>
                  </button>
                </div>
              </section>

              <hr />

              {/* MonkeyType Presets & JSON Import */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Layers className="w-4 h-4 text-main" />
                    <span>MonkeyType Presets</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowJsonImport((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono-num border hover:border-[color:var(--main-color)] text-main transition-all active:scale-95"
                    style={{ backgroundColor: "var(--bg-color)" }}
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>
                      {showJsonImport
                        ? "Hide JSON import"
                        : "Import Settings JSON"}
                    </span>
                  </button>
                </div>

                {presets.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {presets.map((p) => (
                      <div
                        key={p.id}
                        className="inline-flex items-center rounded-full border hover:border-[color:var(--main-color)] transition-all overflow-hidden"
                        style={{
                          backgroundColor: "var(--bg-color)",
                          color: "var(--text-color)",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onApplyPreset(p)}
                          className="pl-3.5 pr-2 py-1.5 text-xs font-mono-num inline-flex items-center gap-1.5 transition-opacity hover:opacity-90 active:scale-95"
                        >
                          <span>{p.name}</span>
                          {p.theme && (
                            <span className="text-[11px] text-sub">
                              · {p.theme.replace(/_/g, " ")}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePreset(p)}
                          className="pr-2.5 pl-1 py-1.5 text-sub hover:text-err transition-colors active:scale-90"
                          title={`Delete preset "${p.name}"`}
                          aria-label={`Delete preset ${p.name}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-sub">
                    Sync with your ApeKey to pull MonkeyType presets
                    automatically, or import your MonkeyType{" "}
                    <span className="font-mono-num text-[color:var(--text-color)]">
                      Export Settings
                    </span>{" "}
                    JSON.
                  </p>
                )}

                {showJsonImport && (
                  <div
                    className="rounded-2xl p-4 border space-y-2.5"
                    style={{ backgroundColor: "var(--bg-color)" }}
                  >
                    <input
                      type="text"
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      placeholder="Preset name (e.g. My MonkeyType Setup)"
                      className="w-full px-3.5 py-1.5 rounded-full text-xs font-mono-num border outline-none"
                      style={{
                        backgroundColor: "var(--sub-alt-color)",
                        color: "var(--text-color)",
                      }}
                    />
                    <textarea
                      rows={4}
                      value={presetJson}
                      onChange={(e) => setPresetJson(e.target.value)}
                      placeholder='Paste JSON from MonkeyType → Settings → Danger Zone → Export Settings (e.g. {"theme":"nord","fontFamily":"Roboto_Mono",...})'
                      className="w-full px-3.5 py-2.5 rounded-2xl text-xs font-mono-num border outline-none resize-y"
                      style={{
                        backgroundColor: "var(--sub-alt-color)",
                        color: "var(--text-color)",
                      }}
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={importing || !presetJson.trim()}
                        onClick={async () => {
                          setImporting(true);
                          try {
                            const ok = await onImportPresetJson(
                              presetName.trim() || "MonkeyType Setup",
                              presetJson
                            );
                            if (ok) {
                              setPresetName("");
                              setPresetJson("");
                              setShowJsonImport(false);
                            }
                          } finally {
                            setImporting(false);
                          }
                        }}
                        className="px-4 py-1.5 rounded-full text-xs font-semibold bg-main transition-all active:scale-95 disabled:opacity-50"
                      >
                        {importing ? "Importing..." : "Import & Apply"}
                      </button>
                    </div>
                  </div>
                )}
              </section>

              <hr />

              {/* Font Family */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Type className="w-4 h-4 text-main" />
                  <span>Font Family</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {MONKEYTYPE_FONTS.map((f) => {
                    const active = settings.fontFamily === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onSelectFont(f.id)}
                        className="px-3.5 py-2 rounded-2xl text-xs border text-left transition-all hover:scale-[1.02] active:scale-[0.98] truncate"
                        style={{
                          fontFamily: f.cssFamily,
                          backgroundColor: active
                            ? "var(--main-color)"
                            : "var(--bg-color)",
                          color: active
                            ? "var(--bg-color)"
                            : "var(--text-color)",
                          borderColor: active
                            ? "var(--main-color)"
                            : "color-mix(in srgb, var(--sub-color) 22%, transparent)",
                        }}
                      >
                        {f.label.replace(" (Default)", "")}
                      </button>
                    );
                  })}
                </div>
              </section>

              <hr />

              {/* Custom Background Image */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <ImageIcon className="w-4 h-4 text-main" />
                    <span>Custom Background Image</span>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.customBackground.enabled}
                      onChange={(e) =>
                        onUpdateCustomBg({ enabled: e.target.checked })
                      }
                      className="accent-[color:var(--main-color)]"
                    />
                    <span>Enabled</span>
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={onTriggerBgUpload}
                    className="px-4 py-2 rounded-full text-xs font-medium border inline-flex items-center justify-center gap-2 hover:border-[color:var(--main-color)] transition-all active:scale-95"
                    style={{ backgroundColor: "var(--bg-color)" }}
                  >
                    <Upload className="w-3.5 h-3.5 text-main" />
                    <span>Upload image file</span>
                  </button>

                  <div className="flex-1 flex gap-2">
                    <input
                      type="url"
                      value={bgUrlInput}
                      onChange={(e) => setBgUrlInput(e.target.value)}
                      placeholder="Or paste an image URL..."
                      className="flex-1 px-4 py-2 rounded-full text-xs font-mono-num border outline-none"
                      style={{
                        backgroundColor: "var(--bg-color)",
                        color: "var(--text-color)",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (bgUrlInput.trim()) {
                          onUpdateCustomBg({
                            source: bgUrlInput.trim(),
                            enabled: true,
                          });
                        }
                      }}
                      className="px-4 py-2 rounded-full text-xs font-semibold bg-main transition-all active:scale-95"
                    >
                      Apply
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <div className="flex justify-between text-xs text-sub mb-1">
                      <span>Blur</span>
                      <span className="font-mono-num">
                        {settings.customBackground.blur}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={1}
                      value={settings.customBackground.blur}
                      onChange={(e) =>
                        onUpdateCustomBg({ blur: Number(e.target.value) })
                      }
                      className="w-full accent-[color:var(--main-color)] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-sub mb-1">
                      <span>Visibility (opacity)</span>
                      <span className="font-mono-num">
                        {Math.round(settings.customBackground.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={0.85}
                      step={0.05}
                      value={settings.customBackground.opacity}
                      onChange={(e) =>
                        onUpdateCustomBg({ opacity: Number(e.target.value) })
                      }
                      className="w-full accent-[color:var(--main-color)] cursor-pointer"
                    />
                  </div>
                </div>

                {settings.customBackground.source && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-sub">Custom image loaded</span>
                    <button
                      type="button"
                      onClick={() => {
                        setBgUrlInput("");
                        onClearCustomBg();
                      }}
                      className="px-3 py-1 rounded-full text-xs text-err transition-all active:scale-95"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--error-color) 14%, transparent)",
                      }}
                    >
                      Clear image
                    </button>
                  </div>
                )}
              </section>

              <hr />

              {/* Themes + Custom Theme Editor (#5) */}
              <section className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Palette className="w-4 h-4 text-main" />
                    <span>Themes</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenThemeEditor}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-mono-num border hover:border-[color:var(--main-color)] text-main transition-all active:scale-95"
                      style={{ backgroundColor: "var(--bg-color)" }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {showThemeEditor ? "Close Editor" : "Custom Theme"}
                      </span>
                    </button>

                    <div className="relative w-full sm:w-48">
                      <Search className="w-3.5 h-3.5 text-sub absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={themeQuery}
                        onChange={(e) => setThemeQuery(e.target.value)}
                        placeholder="Search themes..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-full text-xs font-mono-num border outline-none"
                        style={{
                          backgroundColor: "var(--bg-color)",
                          color: "var(--text-color)",
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Custom Theme Editor Panel */}
                {showThemeEditor && (
                  <div
                    className="rounded-2xl p-4 border space-y-4"
                    style={{ backgroundColor: "var(--bg-color)" }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <input
                        type="text"
                        value={draftLabel}
                        onChange={(e) => setDraftLabel(e.target.value)}
                        placeholder="Custom theme name..."
                        className="flex-1 min-w-[180px] px-3.5 py-1.5 rounded-full text-xs font-mono-num border outline-none"
                        style={{
                          backgroundColor: "var(--sub-alt-color)",
                          color: "var(--text-color)",
                        }}
                      />
                      <span className="text-[11px] font-mono-num text-sub">
                        live preview active
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {COLOR_FIELDS.map(({ key, label }) => (
                        <label
                          key={key}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border cursor-pointer"
                          style={{ backgroundColor: "var(--sub-alt-color)" }}
                        >
                          <div>
                            <div className="text-[11px] text-sub">{label}</div>
                            <div className="text-xs font-mono-num">
                              {draftColors[key]}
                            </div>
                          </div>
                          <input
                            type="color"
                            value={draftColors[key]}
                            onChange={(e) =>
                              handleDraftColorChange(key, e.target.value)
                            }
                            className="w-7 h-7 rounded-full border-0 bg-transparent cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={handleOpenThemeEditor}
                        className="px-4 py-1.5 rounded-full text-xs text-sub hover:text-[color:var(--text-color)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveDraftTheme}
                        className="px-4 py-1.5 rounded-full text-xs font-semibold bg-main transition-all active:scale-95"
                      >
                        Save & Apply Theme
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {filteredThemes.map((t) => {
                    const active = t.name === settings.theme;
                    const isFav = favoriteSet.has(t.name);
                    return (
                      <div key={t.name} className="relative group">
                        <button
                          type="button"
                          onClick={() => onSelectTheme(t.name)}
                          className="w-full flex items-center justify-between gap-2 pl-3 pr-8 py-2 rounded-2xl text-xs font-mono-num transition-all border text-left hover:scale-[1.02] active:scale-[0.98]"
                          style={{
                            backgroundColor: t.bgColor,
                            color: t.textColor,
                            borderColor: active
                              ? t.mainColor
                              : "rgba(255,255,255,0.08)",
                            boxShadow: active
                              ? `0 0 0 1px ${t.mainColor}`
                              : "none",
                          }}
                        >
                          <span className="truncate">{t.label}</span>
                          <span className="flex items-center gap-1 shrink-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: t.mainColor }}
                            />
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: t.subColor }}
                            />
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavoriteTheme(t.name);
                          }}
                          className={`absolute top-1/2 -translate-y-1/2 right-2 p-1 rounded-full transition-opacity ${
                            isFav
                              ? "opacity-100"
                              : "opacity-0 group-hover:opacity-80"
                          }`}
                          style={{ color: t.mainColor }}
                          title={isFav ? "Unpin favorite" : "Pin favorite theme"}
                          aria-label={
                            isFav ? "Unpin favorite" : "Pin favorite theme"
                          }
                        >
                          <Star
                            className="w-3.5 h-3.5"
                            fill={isFav ? "currentColor" : "none"}
                          />
                        </button>
                        {t.isCustom && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteCustomTheme(t);
                            }}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
                            style={{
                              backgroundColor: "var(--error-color)",
                              color: "#ffffff",
                            }}
                            title="Delete custom theme"
                            aria-label="Delete custom theme"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
