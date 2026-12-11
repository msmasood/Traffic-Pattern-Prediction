import { NextRequest, NextResponse } from "next/server";
import {
  getTrafficStateSnapshot,
  isValidCorridorId,
  isValidScenario,
  trainTrafficModel,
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
      { error: "Authentication required to run forecasting models." },
      { status: 401 }
    );
  }

  let epochs = 5;
  let forecastHours = 24;
  let corridorId: CorridorId = "faizabad";
  let scenario: TrafficScenarioId = "am_rush";

  try {
    const body = await req.json();
    if (
      body &&
      typeof body.epochs === "number" &&
      Number.isFinite(body.epochs)
    ) {
      epochs = Math.max(1, Math.min(25, Math.floor(body.epochs)));
    }
    if (
      body &&
      typeof body.forecastHours === "number" &&
      Number.isFinite(body.forecastHours)
    ) {
      forecastHours = Math.max(6, Math.min(48, Math.floor(body.forecastHours)));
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

  const model = trainTrafficModel(epochs, forecastHours, corridorId, scenario);
  const snapshot = getTrafficStateSnapshot(corridorId, scenario);

  return NextResponse.json({
    message: `Calibrated ${corridorId} (${scenario}) for ${model.epochs} epochs — RMSE ${model.finalRmse} vph.`,
    ...snapshot,
  });
}
