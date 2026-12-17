import { NextResponse } from "next/server";

const API_BASE = "https://api.monkeytype.com";

interface MtPbEntry {
  wpm: number;
  raw?: number;
  acc?: number;
  consistency?: number;
  language?: string;
  punctuation?: boolean;
  numbers?: boolean;
  timestamp?: number;
}

interface RawPublicProfile {
  name?: string;
  addedAt?: number;
  typingStats?: {
    completedTests?: number;
    startedTests?: number;
    timeTyping?: number;
  };
  streak?: number;
  maxStreak?: number;
  xp?: number;
  personalBests?: {
    time?: Record<string, MtPbEntry[]>;
    words?: Record<string, MtPbEntry[]>;
  };
}

function pickBestWpm(entries?: MtPbEntry[]): {
  wpm: number;
  acc: number;
  raw: number;
} | null {
  if (!Array.isArray(entries) || entries.length === 0) return null;
  let best = entries[0];
  for (const e of entries) {
    if (e.wpm > best.wpm) best = e;
  }
  return {
    wpm: Math.round(best.wpm * 10) / 10,
    acc: Math.round((best.acc ?? 100) * 10) / 10,
    raw: Math.round((best.raw ?? best.wpm) * 10) / 10,
  };
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await context.params;
    const clean = decodeURIComponent(username || "").trim();
    if (!clean || clean.length > 40) {
      return NextResponse.json(
        { error: "Please enter a valid MonkeyType username." },
        { status: 400 }
      );
    }

    const res = await fetch(
      `${API_BASE}/users/${encodeURIComponent(clean)}/profile`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "mtdb-compare/1.0",
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      if (res.status === 404) {
        return NextResponse.json(
          { error: `User "${clean}" was not found on MonkeyType.` },
          { status: 404 }
        );
      }
      if (res.status === 429) {
        return NextResponse.json(
          { error: "MonkeyType rate limit reached. Try again in a moment." },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: `Could not load profile (${res.status}).` },
        { status: 502 }
      );
    }

    const json = (await res.json()) as { data?: RawPublicProfile };
    const profile = json.data;
    if (!profile) {
      return NextResponse.json(
        { error: `Profile data unavailable for "${clean}".` },
        { status: 404 }
      );
    }

    const timePbs: Record<string, { wpm: number; acc: number; raw: number } | null> = {};
    for (const sec of ["15", "30", "60", "120"]) {
      timePbs[sec] = pickBestWpm(profile.personalBests?.time?.[sec]);
    }

    const wordsPbs: Record<string, { wpm: number; acc: number; raw: number } | null> = {};
    for (const cnt of ["10", "25", "50", "100"]) {
      wordsPbs[cnt] = pickBestWpm(profile.personalBests?.words?.[cnt]);
    }

    const allWpms = [
      ...Object.values(timePbs),
      ...Object.values(wordsPbs),
    ]
      .filter((x): x is { wpm: number; acc: number; raw: number } => Boolean(x))
      .map((x) => x.wpm);

    return NextResponse.json({
      name: profile.name || clean,
      addedAt: profile.addedAt ?? null,
      completedTests: profile.typingStats?.completedTests ?? 0,
      timeTyping: Math.round(profile.typingStats?.timeTyping ?? 0),
      streak: profile.streak ?? 0,
      maxStreak: profile.maxStreak ?? 0,
      bestWpm: allWpms.length > 0 ? Math.max(...allWpms) : 0,
      timePbs,
      wordsPbs,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch profile" },
      { status: 500 }
    );
  }
}
