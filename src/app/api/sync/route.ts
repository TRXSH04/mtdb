import { NextResponse } from "next/server";
import { syncFromMonkeyType } from "@/lib/monkeytype";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      apeKey?: string;
      onOrAfterTimestamp?: number;
      fullSync?: boolean;
    };

    const apeKey = (body.apeKey ?? "").trim();
    if (!apeKey) {
      return NextResponse.json(
        {
          error:
            "No ApeKey provided. Open Settings (or press Esc → Settings) to add your MonkeyType ApeKey.",
        },
        { status: 400 }
      );
    }

    const { results, profile, presets } = await syncFromMonkeyType(apeKey, {
      onOrAfterTimestamp:
        !body.fullSync && typeof body.onOrAfterTimestamp === "number"
          ? body.onOrAfterTimestamp
          : undefined,
      fullSync: Boolean(body.fullSync),
    });

    return NextResponse.json({
      results,
      profile,
      presets,
      fetchedCount: results.length,
      presetsCount: presets.length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 502 }
    );
  }
}
