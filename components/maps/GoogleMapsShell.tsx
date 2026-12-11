"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { APIProvider } from "@vis.gl/react-google-maps";
import { AlertTriangle, Loader2, MapPinOff } from "lucide-react";

const QUOTA_EVENT_NAME = "gmp-quota-exceeded";

declare global {
  interface Window {
    gm_authFailure?: () => void;
    __flowtactGmpQuotaInstalled?: boolean;
  }
}

// Tier-1 Google Maps Platform quota defense at module root (browser-only)
if (typeof window !== "undefined" && !window.__flowtactGmpQuotaInstalled) {
  window.__flowtactGmpQuotaInstalled = true;

  window.gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent(QUOTA_EVENT_NAME));
  };

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    const msg = args.map((a) => String(a)).join(" ");
    if (
      msg.includes("OverQuotaMapError") ||
      msg.includes("QuotaExceededError")
    ) {
      window.dispatchEvent(new CustomEvent(QUOTA_EVENT_NAME));
    }
  };
}

/**
 * Tier-2 quota detector for async Maps JS SDK calls (Places, Routes, etc.).
 * Returns true only for genuine quota/rate exhaustion errors, never empty results.
 */
export function isGmpQuotaError(err: unknown): boolean {
  if (!err) return false;
  const text =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === "object"
        ? JSON.stringify(err)
        : String(err);

  return (
    text.includes("RESOURCE_EXHAUSTED") ||
    text.includes("OVER_QUERY_LIMIT") ||
    text.includes("OverQuotaMapError") ||
    text.includes("QuotaExceededError") ||
    /\b429\b/.test(text)
  );
}

/**
 * Dispatches the global quota-exceeded event when a Tier-2 Maps SDK call hits quota.
 */
export function reportIfQuotaExceeded(err: unknown): boolean {
  if (!isGmpQuotaError(err)) return false;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(QUOTA_EVENT_NAME));
  }
  return true;
}

interface GoogleMapsStatusContextValue {
  hasApiKey: boolean;
  isLoadingKey: boolean;
  quotaExceeded: boolean;
  triggerQuotaWarning: () => void;
}

const GoogleMapsStatusContext = createContext<GoogleMapsStatusContextValue>({
  hasApiKey: false,
  isLoadingKey: false,
  quotaExceeded: false,
  triggerQuotaWarning: () => undefined,
});

export function useGoogleMapsStatus(): GoogleMapsStatusContextValue {
  return useContext(GoogleMapsStatusContext);
}

interface GoogleMapsShellProps {
  apiKey: string;
  loading?: boolean;
  children: ReactNode;
}

export function GoogleMapsShell({
  apiKey,
  loading = false,
  children,
}: GoogleMapsShellProps) {
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const trimmedKey = apiKey.trim();
  const hasApiKey = trimmedKey.length > 0;

  useEffect(() => {
    const handleQuota = () => {
      setQuotaExceeded(true);
    };
    window.addEventListener(QUOTA_EVENT_NAME, handleQuota);
    return () => {
      window.removeEventListener(QUOTA_EVENT_NAME, handleQuota);
    };
  }, []);

  const contextValue = useMemo<GoogleMapsStatusContextValue>(
    () => ({
      hasApiKey,
      isLoadingKey: loading && !hasApiKey,
      quotaExceeded,
      triggerQuotaWarning: () => setQuotaExceeded(true),
    }),
    [hasApiKey, loading, quotaExceeded]
  );

  const innerContent = hasApiKey ? (
    <APIProvider apiKey={trimmedKey} language="en" region="PK">
      {children}
    </APIProvider>
  ) : (
    children
  );

  return (
    <GoogleMapsStatusContext.Provider value={contextValue}>
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm"
        >
          <span className="inline-flex flex-wrap items-center justify-center gap-1.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Google Maps Platform quota reached. If you are the app owner,
              visit{" "}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amber-950 underline hover:text-amber-800"
              >
                maps developer site
              </a>{" "}
              for instructions to update your account.
            </span>
          </span>
        </div>
      )}
      {innerContent}
    </GoogleMapsStatusContext.Provider>
  );
}

export function MapsSessionLoadingNotice() {
  return (
    <div className="flex min-h-[440px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900 sm:min-h-[540px]">
      <Loader2 className="h-7 w-7 animate-spin text-emerald-600 dark:text-emerald-400" />
      <h3 className="mt-3 font-display text-sm font-bold text-slate-950 dark:text-white">
        Connecting Secure Google Maps Session
      </h3>
      <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
        Verifying your authenticated session and initializing Islamabad live
        traffic layers...
      </p>
    </div>
  );
}

export function MissingMapsKeyNotice() {
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
      <MapPinOff className="h-8 w-8 text-amber-600 dark:text-amber-400" />
      <h3 className="mt-3 font-display text-base font-bold text-slate-950 dark:text-white">
        Google Maps Platform Key Unavailable
      </h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        The live Islamabad Traffic Map and Routes API planner require a
        configured Google Maps Platform API key in the environment. Corridor
        telemetry and ITP diversion playbooks remain accessible below.
      </p>
    </div>
  );
}
