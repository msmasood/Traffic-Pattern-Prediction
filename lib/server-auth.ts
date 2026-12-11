import crypto from "crypto";
import type { NextRequest } from "next/server";
import firebaseConfig from "@/firebase-applet-config.json";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface CertCache {
  certs: Record<string, string>;
  expiresAtMs: number;
}

const globalCertStore = globalThis as unknown as {
  __firebaseX509Cache?: CertCache;
};

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const json = Buffer.from(segment, "base64url").toString("utf8");
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

async function getGooglePublicCerts(
  forceRefresh = false
): Promise<Record<string, string>> {
  const now = Date.now();
  if (
    !forceRefresh &&
    globalCertStore.__firebaseX509Cache &&
    globalCertStore.__firebaseX509Cache.expiresAtMs > now
  ) {
    return globalCertStore.__firebaseX509Cache.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Unable to fetch Firebase public signing certificates.");
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  globalCertStore.__firebaseX509Cache = {
    certs,
    expiresAtMs: now + Math.max(60, Math.min(86400, maxAgeSec)) * 1000,
  };

  return certs;
}

/**
 * Cryptographically verifies a Firebase Auth RS256 ID token against Google's
 * official public X.509 certificates and enforces project audience, issuer,
 * expiration, subject, and verified-email requirements.
 */
export async function verifyFirebaseIdToken(
  token: string
): Promise<VerifiedFirebaseUser | null> {
  if (!token || typeof token !== "string") return null;

  const segments = token.split(".");
  if (segments.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = segments;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadB64);

  if (!header || !payload) return null;
  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    return null;
  }

  const projectId = firebaseConfig.projectId;
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  const nowSec = Math.floor(Date.now() / 1000);

  if (payload.aud !== projectId) return null;
  if (payload.iss !== expectedIssuer) return null;
  if (
    typeof payload.sub !== "string" ||
    payload.sub.length === 0 ||
    payload.sub.length > 128
  ) {
    return null;
  }
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 60) return null;
  if (
    typeof payload.auth_time === "number" &&
    payload.auth_time > nowSec + 60
  ) {
    return null;
  }
  if (payload.email_verified !== true || typeof payload.email !== "string") {
    return null;
  }

  let certs = await getGooglePublicCerts(false);
  let certPem = certs[header.kid];
  if (!certPem) {
    certs = await getGooglePublicCerts(true);
    certPem = certs[header.kid];
  }
  if (!certPem) return null;

  const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, "utf8");
  const signature = Buffer.from(signatureB64, "base64url");

  const validSignature = crypto.verify(
    "RSA-SHA256",
    signingInput,
    certPem,
    signature
  );

  if (!validSignature) return null;

  return {
    uid: payload.sub,
    email: payload.email,
    emailVerified: true,
  };
}

/**
 * Extracts and verifies the Bearer Firebase ID token from a NextRequest.
 */
export async function requireAuthenticatedUser(
  req: NextRequest
): Promise<VerifiedFirebaseUser | null> {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    return await verifyFirebaseIdToken(token);
  } catch {
    return null;
  }
}

/**
 * Validates that a browser request originates from the same host when Origin is present.
 */
export function isTrustedSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;

  let originHost = "";
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const candidateHosts = new Set<string>();
  const forwardedHost = req.headers.get("x-forwarded-host");
  const rawHost = req.headers.get("host");

  if (forwardedHost) {
    forwardedHost
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
      .forEach((h) => candidateHosts.add(h));
  }
  if (rawHost) {
    candidateHosts.add(rawHost.trim().toLowerCase());
  }

  const configuredUrls = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.APP_URL,
  ].filter(Boolean) as string[];
  for (const urlStr of configuredUrls) {
    try {
      candidateHosts.add(new URL(urlStr).host.toLowerCase());
    } catch {
      // Ignore malformed optional env URL
    }
  }

  return candidateHosts.has(originHost);
}
