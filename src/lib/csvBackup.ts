import type { MonkeyTypeResult, StoreData } from "@/types/mtdb";

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseBool(v?: string): boolean {
  if (!v) return false;
  const s = v.trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes";
}

function parseCharStats(v?: string): [number, number, number, number] | undefined {
  if (!v) return undefined;
  const parts = v.split(/[;|/]/).map((n) => Number(n.trim()));
  if (parts.length >= 4 && parts.every((n) => !Number.isNaN(n))) {
    return [parts[0], parts[1], parts[2], parts[3]];
  }
  return undefined;
}

export function parseMonkeyTypeCsv(csvText: string): MonkeyTypeResult[] {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("CSV file appears empty or missing data rows.");
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => headers.indexOf(name.toLowerCase());

  const wpmIdx = idx("wpm");
  const accIdx = idx("acc");
  const tsIdx = idx("timestamp");

  if (wpmIdx === -1 || tsIdx === -1) {
    throw new Error(
      "Invalid MonkeyType CSV format. Expected headers including 'wpm' and 'timestamp'."
    );
  }

  const idIdx = idx("_id");
  const isPbIdx = idx("ispb");
  const rawIdx = idx("rawwpm");
  const consIdx = idx("consistency");
  const charIdx = idx("charstats");
  const modeIdx = idx("mode");
  const mode2Idx = idx("mode2");
  const langIdx = idx("language");
  const puncIdx = idx("punctuation");
  const numIdx = idx("numbers");
  const restartIdx = idx("restartcount");
  const durIdx = idx("testduration");

  const parsed: MonkeyTypeResult[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const wpm = Number(cols[wpmIdx]);
    const rawTs = Number(cols[tsIdx]);
    if (Number.isNaN(wpm) || Number.isNaN(rawTs) || rawTs <= 0) continue;

    // Handle seconds vs milliseconds timestamps
    const timestamp = rawTs < 1e12 ? rawTs * 1000 : rawTs;
    const acc = accIdx >= 0 ? Number(cols[accIdx]) : 100;
    const rawWpm = rawIdx >= 0 ? Number(cols[rawIdx]) : wpm;
    const consistency = consIdx >= 0 ? Number(cols[consIdx]) : 0;

    parsed.push({
      _id:
        (idIdx >= 0 && cols[idIdx]) ||
        `csv-${timestamp}-${Math.round(wpm * 10)}`,
      wpm,
      rawWpm: Number.isNaN(rawWpm) ? wpm : rawWpm,
      acc: Number.isNaN(acc) ? 100 : acc,
      consistency: Number.isNaN(consistency) ? 0 : consistency,
      mode: (modeIdx >= 0 && cols[modeIdx]) || "time",
      mode2: (mode2Idx >= 0 && cols[mode2Idx]) || "60",
      language: (langIdx >= 0 && cols[langIdx]) || "english",
      punctuation: puncIdx >= 0 ? parseBool(cols[puncIdx]) : false,
      numbers: numIdx >= 0 ? parseBool(cols[numIdx]) : false,
      isPb: isPbIdx >= 0 ? parseBool(cols[isPbIdx]) : false,
      restartCount: restartIdx >= 0 ? Number(cols[restartIdx]) || 0 : 0,
      testDuration: durIdx >= 0 ? Number(cols[durIdx]) || undefined : undefined,
      charStats: charIdx >= 0 ? parseCharStats(cols[charIdx]) : undefined,
      timestamp,
    });
  }

  if (parsed.length === 0) {
    throw new Error("No valid test rows found in CSV.");
  }

  return parsed;
}

export function exportResultsToCsv(results: MonkeyTypeResult[]): string {
  const headers = [
    "_id",
    "isPb",
    "wpm",
    "acc",
    "rawWpm",
    "consistency",
    "charStats",
    "mode",
    "mode2",
    "restartCount",
    "testDuration",
    "punctuation",
    "numbers",
    "language",
    "timestamp",
  ];

  const rows = results.map((r) => [
    r._id,
    Boolean(r.isPb),
    r.wpm,
    r.acc,
    r.rawWpm,
    r.consistency,
    r.charStats ? r.charStats.join(";") : "",
    r.mode,
    r.mode2,
    r.restartCount ?? 0,
    r.testDuration ?? "",
    Boolean(r.punctuation),
    Boolean(r.numbers),
    r.language,
    r.timestamp,
  ]);

  return [
    headers.join(","),
    ...rows.map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? "");
          return s.includes(",") || s.includes('"')
            ? `"${s.replace(/"/g, '""')}"`
            : s;
        })
        .join(",")
    ),
  ].join("\n");
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportFullBackupJson(store: StoreData): string {
  // Exclude apeKey from backup file for security
  const safeBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: store.profile,
    results: store.results,
    deletedIds: store.deletedIds,
    goals: store.goals,
    presets: store.presets,
    customThemes: store.customThemes,
    settings: store.settings,
  };
  return JSON.stringify(safeBackup, null, 2);
}
