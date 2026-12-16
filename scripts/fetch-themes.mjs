import fs from "fs";
import path from "path";

const MONKEYTYPE_THEMES_TS_URL =
  "https://raw.githubusercontent.com/monkeytypegame/monkeytype/master/frontend/src/ts/constants/themes.ts";

function formatLabel(name) {
  return name
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const nordicSlate = {
  name: "nordic_slate",
  label: "Nordic Slate",
  bgColor: "#1c222b",
  mainColor: "#88c0d0",
  subColor: "#8899ad",
  subAltColor: "#242b36",
  textColor: "#eceff4",
  errorColor: "#bf616a",
};

async function main() {
  const res = await fetch(MONKEYTYPE_THEMES_TS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch MonkeyType themes.ts: ${res.status}`);
  }
  const source = await res.text();

  // Extract each theme block: `"name": { ... }` or `name: { ... }`
  const blockRegex = /["']?([a-zA-Z0-9_]+)["']?\s*:\s*\{([^{}]+)\}/g;
  const pickField = (body, key) => {
    const m = new RegExp(`\\b${key}\\s*:\\s*["']([^"']+)["']`).exec(body);
    return m ? m[1] : null;
  };

  const seen = new Set(["nordic_slate"]);
  const mapped = [];
  let match;
  while ((match = blockRegex.exec(source)) !== null) {
    const [, rawName, body] = match;
    const bgColor = pickField(body, "bg");
    const mainColor = pickField(body, "main");
    const subColor = pickField(body, "sub");
    const subAltColor = pickField(body, "subAlt");
    const textColor = pickField(body, "text");
    const errorColor = pickField(body, "error");

    if (!bgColor || !mainColor || !subColor || !subAltColor || !textColor) {
      continue;
    }

    const name = rawName.trim();
    if (seen.has(name)) continue;
    seen.add(name);

    mapped.push({
      name,
      label: formatLabel(name),
      bgColor,
      mainColor,
      subColor,
      subAltColor,
      textColor,
      errorColor: errorColor || "#ca4754",
    });
  }

  if (mapped.length === 0) {
    throw new Error("Parsed 0 themes from themes.ts");
  }

  mapped.sort((a, b) => a.label.localeCompare(b.label));
  const themes = [nordicSlate, ...mapped];

  const outDir = path.join(process.cwd(), "src", "data");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "themes.json"),
    JSON.stringify(themes, null, 2),
    "utf-8"
  );
  console.log(`Saved ${themes.length} official MonkeyType themes to src/data/themes.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
