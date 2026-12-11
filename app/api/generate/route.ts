import { NextRequest, NextResponse } from "next/server";
import {
  generateSampleTraffic,
  getTrafficStateSnapshot,
  isValidCorridorId,
  isValidScenario,
} from "@/lib/traffic";
import {
  isTrustedSameOrigin,
  requireAuthenticatedUser,
} from "@/lib/server-auth";
import type { CorridorId } from "@/lib/firestore-types";
import type { TrafficScenarioId } from "@/lib/islamabad-corridors";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin." }, { status: 403 });
  }

  const verifiedUser = await requireAuthenticatedUser(req);
  if (!verifiedUser) {
    return NextResponse.json(
      { error: "Authentication required to regenerate corridor telemetry." },
      { status: 401 }
    );
  }

  let periods = 500;
  let corridorId: CorridorId = "faizabad";
  let scenario: TrafficScenarioId = "am_rush";

  try {
    const body = await req.json();
    if (
      body &&
      typeof body.periods === "number" &&
      body.periods >= 168 &&
      body.periods <= 1000
    ) {
      periods = Math.floor(body.periods);
    }
    if (body && isValidCorridorId(body.corridorId)) {
      corridorId = body.corridorId;
    }
    if (body && isValidScenario(body.scenario)) {
      scenario = body.scenario;
    }
  } catch {
    // Use validated defaults
  }

  generateSampleTraffic(periods, corridorId, scenario);
  const snapshot = getTrafficStateSnapshot(corridorId, scenario);
  return NextResponse.json({
    message: `Generated ${periods} hourly telemetry observations for ${corridorId}.`,
    ...snapshot,
  });
}
