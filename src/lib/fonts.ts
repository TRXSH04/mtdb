export interface FontOption {
  id: string;
  label: string;
  cssFamily: string;
  monoFamily: string;
  googleQuery?: string;
}

export const MONKEYTYPE_FONTS: FontOption[] = [
  {
    id: "plus_jakarta_sans",
    label: "Plus Jakarta Sans (Default)",
    cssFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
    monoFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
  },
  {
    id: "roboto_mono",
    label: "Roboto Mono",
    cssFamily: '"Roboto Mono", ui-monospace, monospace',
    monoFamily: '"Roboto Mono", ui-monospace, monospace',
  },
  {
    id: "jetbrains_mono",
    label: "JetBrains Mono",
    cssFamily: '"JetBrains Mono", ui-monospace, monospace',
    monoFamily: '"JetBrains Mono", ui-monospace, monospace',
  },
  {
    id: "fira_code",
    label: "Fira Code",
    cssFamily: '"Fira Code", ui-monospace, monospace',
    monoFamily: '"Fira Code", ui-monospace, monospace',
  },
  {
    id: "lexend_deca",
    label: "Lexend Deca",
    cssFamily: '"Lexend Deca", system-ui, sans-serif',
    monoFamily: '"JetBrains Mono", ui-monospace, monospace',
  },
  {
    id: "ibm_plex_mono",
    label: "IBM Plex Mono",
    cssFamily: '"IBM Plex Mono", ui-monospace, monospace',
    monoFamily: '"IBM Plex Mono", ui-monospace, monospace',
  },
  {
    id: "ubuntu_mono",
    label: "Ubuntu Mono",
    cssFamily: '"Ubuntu Mono", ui-monospace, monospace',
    monoFamily: '"Ubuntu Mono", ui-monospace, monospace',
  },
  {
    id: "source_code_pro",
    label: "Source Code Pro",
    cssFamily: '"Source Code Pro", ui-monospace, monospace',
    monoFamily: '"Source Code Pro", ui-monospace, monospace',
  },
];

export const DEFAULT_FONT_ID = "plus_jakarta_sans";

export function matchFontId(rawName?: string): string | undefined {
  if (!rawName) return undefined;
  const normalized = rawName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const match = MONKEYTYPE_FONTS.find(
    (f) =>
      f.id.replace(/[^a-z0-9]/g, "") === normalized ||
      f.label.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normalized)
  );
  return match?.id;
}

export function getFontById(id?: string): FontOption {
  return (
    MONKEYTYPE_FONTS.find((f) => f.id === id) ?? MONKEYTYPE_FONTS[0]
  );
}

export function applyFontToDocument(fontId?: string) {
  if (typeof document === "undefined") return;
  const font = getFontById(fontId);
  const root = document.documentElement;
  root.style.setProperty("--font-sans", font.cssFamily);
  root.style.setProperty("--font-mono", font.monoFamily);
}
