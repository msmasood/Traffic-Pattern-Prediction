import { NextRequest, NextResponse } from "next/server";
import {
  getTrafficStateSnapshot,
  isValidCorridorId,
  isValidScenario,
} from "@/lib/traffic";
import type { CorridorId } from "@/lib/firestore-types";
import type { TrafficScenarioId } from "@/lib/islamabad-corridors";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawCorridor = searchParams.get("corridorId");
  const rawScenario = searchParams.get("scenario");

  const corridorId: CorridorId = isValidCorridorId(rawCorridor)
    ? rawCorridor
    : "faizabad";
  const scenario: TrafficScenarioId = isValidScenario(rawScenario)
    ? rawScenario
    : "am_rush";

  const snapshot = getTrafficStateSnapshot(corridorId, scenario);
  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "no-store" },
  });
}
