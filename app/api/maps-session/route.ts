import { NextRequest, NextResponse } from "next/server";
import {
  isTrustedSameOrigin,
  requireAuthenticatedUser,
} from "@/lib/server-auth";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json(
      { error: "Forbidden origin." },
      {
        status: 403,
        headers: { "Cache-Control": "no-store, private" },
      }
    );
  }

  const verifiedUser = await requireAuthenticatedUser(req);
  if (!verifiedUser) {
    return NextResponse.json(
      { error: "Authentication required." },
      {
        status: 401,
        headers: { "Cache-Control": "no-store, private" },
      }
    );
  }

  const forceDemoMode =
    process.env.MAPS_DEMO_MODE === "true" ||
    process.env.NEXT_PUBLIC_MAPS_DEMO_MODE === "true";

  const apiKey = forceDemoMode
    ? ""
    : process.env.GOOGLE_MAPS_API_KEY ||
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      "";

  const configured = apiKey.trim().length > 0;

  return NextResponse.json(
    {
      apiKey,
      configured,
      demoMode: !configured,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, private, max-age=0",
        Pragma: "no-cache",
      },
    }
  );
}
