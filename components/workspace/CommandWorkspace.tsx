"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import {
  Map,
  Navigation,
  Activity,
  AlertTriangle,
  BarChart3,
  Settings,
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  ArrowUpRight,
  Compass,
  Loader2,
  User as UserIcon,
} from "lucide-react";
import { useFirebase } from "@/components/providers/FirebaseProvider";
import LoginView from "@/components/auth/LoginView";
import OnboardingCard from "@/components/workspace/OnboardingCard";
import ProfileSettingsPanel from "@/components/workspace/ProfileSettingsPanel";
import LiveIslamabadMapModule from "@/components/workspace/LiveIslamabadMapModule";
import SmartCommuteModule from "@/components/workspace/SmartCommuteModule";
import CommunityAlertsModule from "@/components/workspace/CommunityAlertsModule";
import TwinCityAnalyticsModule from "@/components/workspace/TwinCityAnalyticsModule";
import { GoogleMapsShell } from "@/components/maps/GoogleMapsShell";
import TrafficDashboard from "@/components/TrafficDashboard";
import { ISLAMABAD_CORRIDORS } from "@/lib/islamabad-corridors";
import type { TrafficStateSnapshot } from "@/lib/traffic";
import flowtactLogo from "@/public/images/flowtact-logo.jpg";

type WorkspaceModuleId =
  | "overview"
  | "live-map"
  | "smart-commute"
  | "forecast-studio"
  | "community-hub"
  | "analytics"
  | "settings";

interface NavItem {
  id: WorkspaceModuleId;
  label: string;
  shortPhase: string;
  icon: typeof Map;
}

const SIDEBAR_MODULES: NavItem[] = [
  { id: "overview", label: "Command Overview", shortPhase: "Home", icon: Compass },
  { id: "live-map", label: "Live Islamabad Map", shortPhase: "M01", icon: Map },
  {
    id: "smart-commute",
    label: "Smart Commute & Detours",
    shortPhase: "M02",
    icon: Navigation,
  },
  {
    id: "forecast-studio",
    label: "Predictive Pattern Studio",
    shortPhase: "M03",
    icon: Activity,
  },
  {
    id: "community-hub",
    label: "Community Alerts & ITP",
    shortPhase: "M04",
    icon: AlertTriangle,
  },
  {
    id: "analytics",
    label: "Twin-City Analytics",
    shortPhase: "M05",
    icon: BarChart3,
  },
  {
    id: "settings",
    label: "Profile & Preferences",
    shortPhase: "User",
    icon: Settings,
  },
];

interface CommandWorkspaceProps {
  initialTraffic: TrafficStateSnapshot;
}

export default function CommandWorkspace({
  initialTraffic,
}: CommandWorkspaceProps) {
  const {
    user,
    profile,
    authReady,
    profileLoading,
    theme,
    setTheme,
    toggleTheme,
    logOut,
    saveUserProfile,
  } = useFirebase();

  const [activeModule, setActiveModule] =
    useState<WorkspaceModuleId>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [focusedCorridorId, setFocusedCorridorId] = useState<string>("faizabad");
  const [mapsApiKey, setMapsApiKey] = useState<string>("");
  const [mapsSessionLoading, setMapsSessionLoading] = useState<boolean>(false);

  const userUid = user?.uid ?? "";
  const userRef = useRef(user);
  userRef.current = user;

  // Support validated deep links from landing page (e.g. /dashboard?module=live-map&corridor=faizabad)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const requestedModule = params.get("module");
    const requestedCorridor = params.get("corridor");

    const allowedModules = new Set<WorkspaceModuleId>([
      "overview",
      "live-map",
      "smart-commute",
      "forecast-studio",
      "community-hub",
      "analytics",
      "settings",
    ]);

    if (
      requestedModule &&
      allowedModules.has(requestedModule as WorkspaceModuleId)
    ) {
      setActiveModule(requestedModule as WorkspaceModuleId);
    }

    if (
      requestedCorridor &&
      ISLAMABAD_CORRIDORS.some((c) => c.id === requestedCorridor)
    ) {
      setFocusedCorridorId(requestedCorridor);
    }
  }, []);

  // Request Maps session credential strictly after Firebase sign-in (never in public SSR HTML)
  useEffect(() => {
    const activeUser = userRef.current;
    if (!userUid || !activeUser) {
      setMapsApiKey("");
      setMapsSessionLoading(false);
      return;
    }

    let cancelled = false;
    setMapsSessionLoading(true);
    activeUser
      .getIdToken()
      .then((idToken) =>
        fetch("/api/maps-session", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
          cache: "no-store",
        })
      )
      .then((res) => (res.ok ? res.json() : { apiKey: "" }))
      .then((data: { apiKey?: string }) => {
        if (!cancelled && typeof data?.apiKey === "string") {
          setMapsApiKey(data.apiKey);
        }
      })
      .catch(() => {
        if (!cancelled) setMapsApiKey("");
      })
      .finally(() => {
        if (!cancelled) setMapsSessionLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userUid]);

  const watchedCorridor = useMemo(() => {
    const id = profile?.preferredCorridor ?? "faizabad";
    return (
      ISLAMABAD_CORRIDORS.find((c) => c.id === id) ?? ISLAMABAD_CORRIDORS[0]
    );
  }, [profile?.preferredCorridor]);

  const currentNav = useMemo(
    () =>
      SIDEBAR_MODULES.find((item) => item.id === activeModule) ??
      SIDEBAR_MODULES[0],
    [activeModule]
  );

  // Auth loading skeleton
  if (!authReady || (user && profileLoading && !profile)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
          <p className="text-sm font-medium text-slate-300">
            Initializing FlowTact Islamabad workspace...
          </p>
        </div>
      </div>
    );
  }

  // Gate unauthenticated users with branded Google Sign-In screen
  if (!user) {
    return <LoginView />;
  }

  return (
    <div className={theme === "dark" ? "dark" : ""}>
      <GoogleMapsShell apiKey={mapsApiKey} loading={mapsSessionLoading}>
        <div className="flex min-h-screen bg-slate-50 text-slate-900 transition-colors duration-150 dark:bg-slate-950 dark:text-slate-100">
        {/* Mobile Sidebar Backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Fixed 260px Command Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col justify-between border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div>
            {/* Sidebar Brand Header */}
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
              <Link
                href="/"
                className="flex items-center gap-2.5 whitespace-nowrap"
              >
                <Image
                  src={flowtactLogo}
                  alt="FlowTact Islamabad emblem"
                  width={28}
                  height={28}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-md object-contain"
                />
                <span className="font-display text-base font-bold tracking-tight text-slate-950 dark:text-white">
                  FlowTact
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="rounded-md p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Navigation Items */}
            <nav aria-label="Workspace modules" className="space-y-1 p-3">
              {SIDEBAR_MODULES.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-emerald-700 text-white"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive
                          ? "text-emerald-100"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {item.shortPhase}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Authenticated User Footer & VisionTact Attribution */}
          <div className="border-t border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.photoURL}
                  alt={profile?.displayName || "User avatar"}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
                  <UserIcon className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-950 dark:text-white">
                  {profile?.displayName || user.displayName || "FlowTact User"}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {profile?.persona === "analyst"
                    ? "Traffic Analyst"
                    : "Twin-City Commuter"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void logOut()}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-500">
              flowtact.visiontact.com · VisionTact · Concept by Saqib Masood
            </p>
          </div>
        </aside>

        {/* Main Command Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Contextual Header */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex min-w-0 items-center gap-2 text-sm">
                <span className="hidden text-slate-500 dark:text-slate-400 sm:inline">
                  FlowTact Islamabad
                </span>
                <span
                  aria-hidden="true"
                  className="hidden text-slate-400 dark:text-slate-600 sm:inline"
                >
                  /
                </span>
                <h1 className="truncate font-display font-bold text-slate-950 dark:text-white">
                  {currentNav.label}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark and light workspace theme"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Daylight</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-slate-700" />
                    <span className="hidden sm:inline">Dark Command</span>
                  </>
                )}
              </button>

              <Link
                href="/"
                className="hidden items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white md:inline-flex"
              >
                Public Site
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </header>

          {/* Active Module Viewport */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            {profile && !profile.onboardingCompleted && (
              <OnboardingCard profile={profile} onSave={saveUserProfile} />
            )}

            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              {/* OVERVIEW VIEW */}
              {activeModule === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Configured Daily Commute
                      </p>
                      <p className="mt-2 font-display text-base font-bold text-slate-950 dark:text-white">
                        {profile?.homeSector || "I-8 / Faizabad"} →{" "}
                        {profile?.workSector || "F-6 / Blue Area"}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        Synced with Cloud Firestore ·{" "}
                        <button
                          type="button"
                          onClick={() => setActiveModule("settings")}
                          className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          Edit sectors
                        </button>
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Primary Watched Corridor
                      </p>
                      <p className="mt-2 font-display text-base font-bold text-slate-950 dark:text-white">
                        {watchedCorridor.name}
                      </p>
                      <p className="mt-1.5 font-mono text-xs tabular-nums text-amber-700 dark:text-amber-400">
                        Peak: {watchedCorridor.peakWindows}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Recommended ITP Bypass
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-950 dark:text-white">
                        {watchedCorridor.itpBypassRoutes[0]}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        Secondary: {watchedCorridor.itpBypassRoutes[1]}
                      </p>
                    </div>
                  </div>

                  {/* 6-Corridor Operational Table */}
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                      <div>
                        <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                          Islamabad 6-Corridor Operational Matrix
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Morning surge baseline across monitored ICT arterials
                          — select any corridor to inspect live traffic
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveModule("live-map")}
                          className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          Open Live Traffic Map
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveModule("smart-commute")}
                          className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Plan Smart Detour
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                          <tr>
                            <th className="px-5 py-3 font-semibold">Corridor</th>
                            <th className="px-4 py-3 font-semibold">
                              Primary Bottleneck
                            </th>
                            <th className="px-4 py-3 text-right font-semibold">
                              AM Speed
                            </th>
                            <th className="px-4 py-3 text-right font-semibold">
                              AM Delay
                            </th>
                            <th className="px-4 py-3 font-semibold">Status</th>
                            <th className="px-4 py-3 font-semibold">
                              ITP Bypass
                            </th>
                            <th className="px-5 py-3 text-right font-semibold">
                              Action
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {ISLAMABAD_CORRIDORS.map((corridor) => {
                            const am = corridor.scenarios.am_rush;
                            const statusColor =
                              am.status === "Severe"
                                ? "text-red-600 dark:text-red-400"
                                : am.status === "Heavy"
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-emerald-700 dark:text-emerald-400";
                            return (
                              <tr
                                key={corridor.id}
                                className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                              >
                                <td className="px-5 py-3.5 font-semibold text-slate-950 dark:text-white">
                                  {corridor.name}
                                  <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                    {corridor.sectors}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                                  {corridor.primaryBottleneck}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                                  {am.avgSpeedKmh} km/h
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                                  +{am.delayMinutes} min
                                </td>
                                <td
                                  className={`px-4 py-3.5 font-semibold ${statusColor}`}
                                >
                                  {am.status}
                                </td>
                                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                                  {corridor.itpBypassRoutes[0]}
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFocusedCorridorId(corridor.id);
                                      setActiveModule("live-map");
                                    }}
                                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-emerald-600 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                                  >
                                    Inspect
                                    <ArrowUpRight className="h-3 w-3" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 1: LIVE ISLAMABAD MAP & CORRIDOR INTELLIGENCE */}
              {activeModule === "live-map" && (
                <LiveIslamabadMapModule
                  initialCorridorId={
                    focusedCorridorId ||
                    profile?.preferredCorridor ||
                    "faizabad"
                  }
                  onLaunchDetour={(corridorId) => {
                    setFocusedCorridorId(corridorId);
                    setActiveModule("smart-commute");
                  }}
                />
              )}

              {/* MODULE 2: SMART COMMUTE & DETOUR PLANNER */}
              {activeModule === "smart-commute" && (
                <SmartCommuteModule
                  focusCorridorId={focusedCorridorId}
                  onInspectCorridorOnMap={(corridorId) => {
                    setFocusedCorridorId(corridorId);
                    setActiveModule("live-map");
                  }}
                />
              )}

              {/* MODULE 3: PREDICTIVE PATTERN STUDIO */}
              {activeModule === "forecast-studio" && (
                <TrafficDashboard initialData={initialTraffic} embedded />
              )}

              {/* MODULE 4: COMMUNITY ALERTS & ITP ADVISORY HUB */}
              {activeModule === "community-hub" && (
                <CommunityAlertsModule
                  onInspectCorridorOnMap={(corridorId) => {
                    setFocusedCorridorId(corridorId);
                    setActiveModule("live-map");
                  }}
                />
              )}

              {/* MODULE 5: TWIN-CITY ANALYTICS & TRANSIT INSIGHTS */}
              {activeModule === "analytics" && <TwinCityAnalyticsModule />}

              {/* PROFILE & SETTINGS */}
              {activeModule === "settings" && profile && (
                <ProfileSettingsPanel
                  profile={profile}
                  theme={theme}
                  onSave={saveUserProfile}
                  onThemeChange={setTheme}
                />
              )}
            </motion.div>
          </main>
        </div>
        </div>
      </GoogleMapsShell>
    </div>
  );
}
