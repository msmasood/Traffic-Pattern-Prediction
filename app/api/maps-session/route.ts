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

  const apiKey =
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    "";

  return NextResponse.json(
    {
      apiKey,
      configured: apiKey.trim().length > 0,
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
