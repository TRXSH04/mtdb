import themesData from "@/data/themes.json";
import type { ThemeDefinition } from "@/types/mtdb";

export const THEMES: ThemeDefinition[] = themesData as ThemeDefinition[];

export const DEFAULT_THEME_NAME = "nordic_slate";

export function getAllThemes(
  customThemes: ThemeDefinition[] = []
): ThemeDefinition[] {
  return [...customThemes, ...THEMES];
}

export function getThemeByName(
  name: string,
  customThemes: ThemeDefinition[] = []
): ThemeDefinition {
  return (
    customThemes.find((t) => t.name === name) ??
    THEMES.find((t) => t.name === name) ??
    THEMES.find((t) => t.name === DEFAULT_THEME_NAME) ??
    THEMES[0]
  );
}

export function applyThemeToDocument(theme: ThemeDefinition) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--bg-color", theme.bgColor);
  root.style.setProperty("--main-color", theme.mainColor);
  root.style.setProperty("--sub-color", theme.subColor);
  root.style.setProperty("--sub-alt-color", theme.subAltColor);
  root.style.setProperty("--text-color", theme.textColor);
  root.style.setProperty("--error-color", theme.errorColor);

  // Sync browser tab favicon colors to the active theme (just like MonkeyType)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${theme.bgColor}"/><text x="32" y="34" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-weight="700" font-size="27" letter-spacing="-1.5" fill="${theme.mainColor}">mt</text><rect x="16" y="46" width="8" height="6" rx="2.5" fill="${theme.mainColor}" fill-opacity="0.45"/><rect x="28" y="43" width="8" height="9" rx="2.5" fill="${theme.mainColor}" fill-opacity="0.72"/><rect x="40" y="39" width="8" height="13" rx="2.5" fill="${theme.mainColor}"/></svg>`;
  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.type = "image/svg+xml";
  link.href = href;
}
