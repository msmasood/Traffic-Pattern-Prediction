"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import {
  ArrowLeftRight,
  Bookmark,
  BookmarkCheck,
  Clock,
  Layers,
  Loader2,
  MapPin,
  Navigation,
  Play,
  Route as RouteIcon,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import {
  BLUEPRINT_LIMITS,
  sanitizeText,
  type SavedRouteDoc,
} from "@/lib/firestore-types";
import { ISLAMABAD_CORRIDORS } from "@/lib/islamabad-corridors";
import { useFirebase } from "@/components/providers/FirebaseProvider";
import {
  MapsSessionLoadingNotice,
  reportIfQuotaExceeded,
  useGoogleMapsStatus,
} from "@/components/maps/GoogleMapsShell";
import IslamabadPlaceSearch, {
  type SelectedPlacePoint,
} from "@/components/maps/IslamabadPlaceSearch";
import IslamabadDemoMap from "@/components/maps/IslamabadDemoMap";
import {
  computeIslamabadDemoRoutes,
  type DemoRoutePolylineOption,
} from "@/lib/islamabad-demo-routing";

type CommuteSubTab = "optimizer" | "saved" | "playbooks";

export interface ComputedRouteOption {
  index: number;
  summary: string;
  distanceKm: number;
  durationMin: number;
  staticDurationMin: number;
  trafficDelayMin: number;
  labels: string[];
  warnings: string[];
}

interface ActiveRouteQuery {
  originLat: number;
  originLng: number;
  destinationLat: number;
  destinationLng: number;
  nonce: number;
}

const ISLAMABAD_CENTER = { lat: 33.6844, lng: 73.0479 };

function isWithinIslamabadBounds(lat: number, lng: number): boolean {
  return lat >= 33.4 && lat <= 33.95 && lng >= 72.7 && lng <= 73.45;
}

function buildCorridorPoint(corridorId: string): SelectedPlacePoint {
  const found =
    ISLAMABAD_CORRIDORS.find((c) => c.id === corridorId) ??
    ISLAMABAD_CORRIDORS[0];
  return {
    label: found.name,
    formattedAddress: `${found.sectors}, Islamabad`,
    lat: found.coordinates.lat,
    lng: found.coordinates.lng,
  };
}

const CORRIDOR_ROUTE_PRESETS: Array<{
  id: string;
  label: string;
  originCorridorId: string;
  destinationCorridorId: string;
  corridorMatchId: string;
}> = [
  {
    id: "faizabad-bluearea",
    label: "Faizabad → Blue Area",
    originCorridorId: "faizabad",
    destinationCorridorId: "blue-area-red-zone",
    corridorMatchId: "faizabad",
  },
  {
    id: "expressway-zeropoint",
    label: "Expressway (Koral) → Zero Point",
    originCorridorId: "expressway",
    destinationCorridorId: "zero-point",
    corridorMatchId: "expressway",
  },
  {
    id: "srinagar-bluearea",
    label: "Srinagar Hwy → Serena / Red Zone",
    originCorridorId: "srinagar-highway",
    destinationCorridorId: "blue-area-red-zone",
    corridorMatchId: "srinagar-highway",
  },
  {
    id: "h8-bluearea",
    label: "H-8 / IJP → Blue Area",
    originCorridorId: "ijp-margalla-h8",
    destinationCorridorId: "blue-area-red-zone",
    corridorMatchId: "ijp-margalla-h8",
  },
];

function formatRouteLabel(raw: string): string {
  switch (raw) {
    case "DEFAULT_ROUTE":
      return "Fastest Traffic-Aware";
    case "DEFAULT_ROUTE_ALTERNATE":
      return "Alternative Bypass";
    case "FUEL_EFFICIENT":
      return "Fuel Efficient";
    default:
      return raw.replace(/_/g, " ");
  }
}

function RouteTrafficLayer({ enabled }: { enabled: boolean }) {
  const map = useMap();
  const mapsLib = useMapsLibrary("maps");
  const layerRef = useRef<google.maps.TrafficLayer | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (!layerRef.current) {
      layerRef.current = new mapsLib.TrafficLayer();
    }
    layerRef.current.setMap(enabled ? map : null);
    return () => {
      layerRef.current?.setMap(null);
    };
  }, [map, mapsLib, enabled]);

  return null;
}

interface RoutesMapRendererProps {
  querySpec: ActiveRouteQuery | null;
  selectedRouteIndex: number;
  onRoutesComputed: (routes: ComputedRouteOption[]) => void;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (error: string | null) => void;
}

function RoutesMapRenderer({
  querySpec,
  selectedRouteIndex,
  onRoutesComputed,
  onLoadingChange,
  onErrorChange,
}: RoutesMapRendererProps) {
  const map = useMap();
  const routesLib = useMapsLibrary("routes");

  const routesObjectsRef = useRef<google.maps.routes.Route[]>([]);
  const polylinesByRouteRef = useRef<google.maps.Polyline[][]>([]);
  const waypointMarkersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>(
    []
  );
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);

  const onRoutesComputedRef = useRef(onRoutesComputed);
  const onLoadingChangeRef = useRef(onLoadingChange);
  const onErrorChangeRef = useRef(onErrorChange);

  useEffect(() => {
    onRoutesComputedRef.current = onRoutesComputed;
    onLoadingChangeRef.current = onLoadingChange;
    onErrorChangeRef.current = onErrorChange;
  });

  const clearRenderedOverlays = useCallback(() => {
    polylinesByRouteRef.current.forEach((group) => {
      group.forEach((p) => p.setMap(null));
    });
    polylinesByRouteRef.current = [];

    waypointMarkersRef.current.forEach((m) => {
      m.map = null;
    });
    waypointMarkersRef.current = [];
  }, []);

  const originLat = querySpec?.originLat ?? 0;
  const originLng = querySpec?.originLng ?? 0;
  const destinationLat = querySpec?.destinationLat ?? 0;
  const destinationLng = querySpec?.destinationLng ?? 0;
  const nonce = querySpec?.nonce ?? 0;

  // Compute routes ONLY when an explicit compute query nonce is triggered
  useEffect(() => {
    if (nonce === 0 || !routesLib || !map) return;

    const requestKey = `${originLat.toFixed(5)},${originLng.toFixed(5)}->${destinationLat.toFixed(5)},${destinationLng.toFixed(5)}#${nonce}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let activePromise: ReturnType<
      typeof google.maps.routes.Route.computeRoutes
    >;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      clearRenderedOverlays();
      routesObjectsRef.current = [];

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destinationLat, lng: destinationLng },
        travelMode: "DRIVING",
        routingPreference: "TRAFFIC_AWARE",
        computeAlternativeRoutes: true,
        language: "en",
        region: "PK",
        internalUsageAttributionIds: ["gmp_mcp_codeassist_v1_aistudio"],
        fields: [
          "path",
          "distanceMeters",
          "durationMillis",
          "staticDurationMillis",
          "description",
          "routeLabels",
          "viewport",
          "legs",
          "warnings",
        ],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorChangeRef.current(null);
    onLoadingChangeRef.current(true);

    activePromise
      .then(async (result) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingChangeRef.current(false);

        const routes = result?.routes ?? [];
        if (routes.length === 0) {
          onRoutesComputedRef.current([]);
          onErrorChangeRef.current(
            "No driving route found between those Islamabad locations."
          );
          return;
        }

        routesObjectsRef.current = routes;

        // Render all returned polylines (primary highlighted, alternatives secondary)
        const renderedGroups: google.maps.Polyline[][] = routes.map(
          (route, idx) => {
            const isPrimary = idx === 0;
            const lines = route.createPolylines();
            lines.forEach((polyline) => {
              polyline.setOptions({
                strokeColor: isPrimary ? "#059669" : "#64748b",
                strokeWeight: isPrimary ? 7 : 5,
                strokeOpacity: isPrimary ? 0.95 : 0.65,
                zIndex: isPrimary ? 10 : 4,
              });
              polyline.setMap(map);
            });
            return lines;
          }
        );
        polylinesByRouteRef.current = renderedGroups;

        // Render origin/destination AdvancedMarkerElements for the primary route
        try {
          const markers = await routes[0].createWaypointAdvancedMarkers();
          if (!cancelled) {
            markers.forEach((marker) => {
              marker.map = map;
            });
            waypointMarkersRef.current = markers;
          } else {
            markers.forEach((marker) => {
              marker.map = null;
            });
          }
        } catch (markerErr) {
          console.error("Waypoint marker creation failed:", markerErr);
        }

        if (routes[0].viewport) {
          map.fitBounds(routes[0].viewport);
        }

        const summaries: ComputedRouteOption[] = routes.map((route, idx) => {
          const distanceMeters = route.distanceMeters ?? 0;
          const durationMillis = route.durationMillis ?? 0;
          const staticDurationMillis =
            route.staticDurationMillis ?? durationMillis;

          const durationMin = Math.max(1, Math.round(durationMillis / 60000));
          const staticDurationMin = Math.max(
            1,
            Math.round(staticDurationMillis / 60000)
          );
          const trafficDelayMin = Math.max(
            0,
            Math.round((durationMillis - staticDurationMillis) / 60000)
          );

          return {
            index: idx,
            summary:
              route.description && route.description.trim().length > 0
                ? route.description
                : idx === 0
                  ? "Primary Recommended Arterial"
                  : `Alternative Bypass #${idx}`,
            distanceKm: Number((distanceMeters / 1000).toFixed(1)),
            durationMin,
            staticDurationMin,
            trafficDelayMin,
            labels: (route.routeLabels ?? []).map(formatRouteLabel),
            warnings: route.warnings ?? [],
          };
        });

        onRoutesComputedRef.current(summaries);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        // Latch failed key so failed requests never auto-retry
        lastFetchedKeyRef.current = requestKey;
        onLoadingChangeRef.current(false);
        onRoutesComputedRef.current([]);
        const isQuota = reportIfQuotaExceeded(err);
        onErrorChangeRef.current(
          isQuota
            ? "Google Maps Routes API quota reached."
            : err instanceof Error
              ? err.message
              : "Failed to calculate traffic-aware routes."
        );
        console.error("Route.computeRoutes failed:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [
    routesLib,
    map,
    originLat,
    originLng,
    destinationLat,
    destinationLng,
    nonce,
    clearRenderedOverlays,
  ]);

  // Restyle polylines & fit bounds when user clicks an alternative route card (no new API call)
  useEffect(() => {
    if (!map || polylinesByRouteRef.current.length === 0) return;

    polylinesByRouteRef.current.forEach((group, idx) => {
      const isSelected = idx === selectedRouteIndex;
      group.forEach((polyline) => {
        polyline.setOptions({
          strokeColor: isSelected ? "#059669" : "#64748b",
          strokeWeight: isSelected ? 7 : 5,
          strokeOpacity: isSelected ? 0.95 : 0.6,
          zIndex: isSelected ? 10 : 4,
        });
      });
    });

    const chosen = routesObjectsRef.current[selectedRouteIndex];
    if (chosen?.viewport) {
      map.fitBounds(chosen.viewport);
    }
  }, [map, selectedRouteIndex]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearRenderedOverlays();
    };
  }, [clearRenderedOverlays]);

  return null;
}

interface SmartCommuteModuleProps {
  focusCorridorId?: string | null;
  onInspectCorridorOnMap?: (corridorId: string) => void;
}

export default function SmartCommuteModule({
  focusCorridorId,
  onInspectCorridorOnMap,
}: SmartCommuteModuleProps) {
  const { user, profile } = useFirebase();
  const { hasApiKey, isLoadingKey } = useGoogleMapsStatus();

  const [subTab, setSubTab] = useState<CommuteSubTab>("optimizer");
  const [trafficLayerOn, setTrafficLayerOn] = useState(true);

  const initialPreset = useMemo(() => {
    if (focusCorridorId) {
      const match = CORRIDOR_ROUTE_PRESETS.find(
        (p) => p.corridorMatchId === focusCorridorId
      );
      if (match) return match;
    }
    return CORRIDOR_ROUTE_PRESETS[0];
  }, [focusCorridorId]);

  const [origin, setOrigin] = useState<SelectedPlacePoint | null>(() =>
    buildCorridorPoint(initialPreset.originCorridorId)
  );
  const [destination, setDestination] = useState<SelectedPlacePoint | null>(
    () => buildCorridorPoint(initialPreset.destinationCorridorId)
  );

  // Update preset endpoints if user jumps from Module 1 targeting a different corridor
  const prevFocusRef = useRef<string | null | undefined>(focusCorridorId);
  useEffect(() => {
    if (focusCorridorId && focusCorridorId !== prevFocusRef.current) {
      prevFocusRef.current = focusCorridorId;
      const match =
        CORRIDOR_ROUTE_PRESETS.find(
          (p) => p.corridorMatchId === focusCorridorId
        ) ?? CORRIDOR_ROUTE_PRESETS[0];
      setOrigin(buildCorridorPoint(match.originCorridorId));
      setDestination(buildCorridorPoint(match.destinationCorridorId));
      setSubTab("optimizer");
    }
  }, [focusCorridorId]);

  const [activeQuery, setActiveQuery] = useState<ActiveRouteQuery | null>(null);
  const [computedRoutes, setComputedRoutes] = useState<ComputedRouteOption[]>(
    []
  );
  const [demoRoutes, setDemoRoutes] = useState<DemoRoutePolylineOption[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [computing, setComputing] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Firestore Saved Commutes State
  const [savedRoutes, setSavedRoutes] = useState<SavedRouteDoc[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [savedError, setSavedError] = useState<string | null>(null);

  const [saveLabel, setSaveLabel] = useState("");
  const [savingRoute, setSavingRoute] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const uid = user?.uid ?? "";
  const hasProfileDoc = Boolean(profile?.uid);

  const loadSavedRoutes = useCallback(async () => {
    if (!uid) return;
    setSavedLoading(true);
    setSavedError(null);
    const path = `users/${uid}/savedRoutes`;

    try {
      const q = query(
        collection(db, "users", uid, "savedRoutes"),
        where("ownerId", "==", uid),
        limit(30)
      );
      const snap = await getDocs(q);
      const rows: SavedRouteDoc[] = snap.docs.map((d) => {
        const data = d.data() as Omit<SavedRouteDoc, "id">;
        return {
          id: d.id,
          ...data,
        };
      });
      setSavedRoutes(rows);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        setSavedError(
          wrapped instanceof Error
            ? "Could not load your saved commutes from Firestore."
            : "Could not load saved commutes."
        );
      }
    } finally {
      setSavedLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    if (uid && hasProfileDoc) {
      void loadSavedRoutes();
    }
  }, [uid, hasProfileDoc, loadSavedRoutes]);

  // Auto-populate initial Demo Mode routes on load so map shows primary vs ITP bypass immediately
  useEffect(() => {
    if (hasApiKey || isLoadingKey || !origin || !destination) return;
    if (demoRoutes.length === 0) {
      const generated = computeIslamabadDemoRoutes(origin, destination);
      setDemoRoutes(generated);
      setComputedRoutes(generated);
      setSelectedRouteIndex(0);
    }
  }, [hasApiKey, isLoadingKey, origin, destination, demoRoutes.length]);

  const triggerComputeRoutes = (
    orig: SelectedPlacePoint,
    dest: SelectedPlacePoint
  ) => {
    setSelectedRouteIndex(0);
    setSaveFeedback(null);
    setRouteError(null);

    if (!hasApiKey) {
      const generated = computeIslamabadDemoRoutes(orig, dest);
      setDemoRoutes(generated);
      setComputedRoutes(generated);
      return;
    }

    setActiveQuery((prev) => ({
      originLat: orig.lat,
      originLng: orig.lng,
      destinationLat: dest.lat,
      destinationLng: dest.lng,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  };

  const handleComputeClick = () => {
    if (!origin || !destination) {
      setRouteError("Select both an origin and destination in Islamabad first.");
      return;
    }
    triggerComputeRoutes(origin, destination);
  };

  const handleSwapEndpoints = () => {
    const nextOrigin = destination;
    const nextDest = origin;
    setOrigin(nextOrigin);
    setDestination(nextDest);
    setComputedRoutes([]);
    setDemoRoutes([]);
    setRouteError(null);
  };

  const handleApplyPreset = (preset: (typeof CORRIDOR_ROUTE_PRESETS)[number]) => {
    const nextOrigin = buildCorridorPoint(preset.originCorridorId);
    const nextDest = buildCorridorPoint(preset.destinationCorridorId);
    setOrigin(nextOrigin);
    setDestination(nextDest);
    setSaveLabel(preset.label);
    setRouteError(null);
    if (!hasApiKey) {
      const generated = computeIslamabadDemoRoutes(nextOrigin, nextDest);
      setDemoRoutes(generated);
      setComputedRoutes(generated);
      setSelectedRouteIndex(0);
    }
  };

  const selectedRoute = computedRoutes[selectedRouteIndex] ?? null;

  const handleSaveCommute = async () => {
    if (!uid || !hasProfileDoc || !origin || !destination) return;
    setSaveFeedback(null);

    const cleanedLabel = sanitizeText(
      saveLabel || `${origin.label} to ${destination.label}`,
      BLUEPRINT_LIMITS.routeLabelMax
    );
    if (cleanedLabel.length < 2) {
      setSaveFeedback("Enter a route name of at least 2 characters.");
      return;
    }

    if (
      !isWithinIslamabadBounds(origin.lat, origin.lng) ||
      !isWithinIslamabadBounds(destination.lat, destination.lng)
    ) {
      setSaveFeedback(
        "Saved commutes must stay within Islamabad & Rawalpindi geographic bounds."
      );
      return;
    }

    const routeId = `route_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `users/${uid}/savedRoutes/${routeId}`;
    const durationVal = Math.min(
      360,
      Math.max(1, Math.round(selectedRoute?.durationMin ?? 20))
    );

    const payload = {
      ownerId: uid,
      label: cleanedLabel,
      originLabel: sanitizeText(
        origin.label,
        BLUEPRINT_LIMITS.addressLabelMax
      ),
      destinationLabel: sanitizeText(
        destination.label,
        BLUEPRINT_LIMITS.addressLabelMax
      ),
      originLat: Number(origin.lat.toFixed(6)),
      originLng: Number(origin.lng.toFixed(6)),
      destinationLat: Number(destination.lat.toFixed(6)),
      destinationLng: Number(destination.lng.toFixed(6)),
      preferredBypass: sanitizeText(
        selectedRoute?.summary || "Traffic-Aware Arterial",
        BLUEPRINT_LIMITS.bypassMax
      ),
      lastDurationMin: durationVal,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    setSavingRoute(true);
    try {
      await setDoc(doc(db, "users", uid, "savedRoutes", routeId), payload);
      setSaveLabel("");
      setSaveFeedback("Commute saved to your Cloud Firestore library.");
      await loadSavedRoutes();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        setSaveFeedback("Unable to save commute. Please verify your session.");
      }
    } finally {
      setSavingRoute(false);
    }
  };

  const handleRunSavedRoute = (route: SavedRouteDoc) => {
    const orig: SelectedPlacePoint = {
      label: route.originLabel,
      formattedAddress: route.originLabel,
      lat: route.originLat,
      lng: route.originLng,
    };
    const dest: SelectedPlacePoint = {
      label: route.destinationLabel,
      formattedAddress: route.destinationLabel,
      lat: route.destinationLat,
      lng: route.destinationLng,
    };
    setOrigin(orig);
    setDestination(dest);
    setSaveLabel(route.label);
    setSubTab("optimizer");
    triggerComputeRoutes(orig, dest);
  };

  const handleDeleteSavedRoute = async (routeId: string) => {
    if (!uid) return;
    setDeletingId(routeId);
    const path = `users/${uid}/savedRoutes/${routeId}`;
    try {
      await deleteDoc(doc(db, "users", uid, "savedRoutes", routeId));
      setSavedRoutes((prev) => prev.filter((r) => r.id !== routeId));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        setSavedError("Unable to delete that saved commute.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Module Header & Sub-Tabs */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Module 02 · Google Routes API & Places API (New) · Cloud Firestore
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
            Smart Commute & ITP Detour Planner
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Search Islamabad & Rawalpindi destinations, compare traffic-aware
            routes vs bypasses, and save daily commutes.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Commute planner sections"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: "optimizer", label: "Route Optimizer" },
              {
                id: "saved",
                label: `Saved Daily Commutes (${savedRoutes.length})`,
              },
              { id: "playbooks", label: "ITP Diversion Playbooks" },
            ] as const
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-emerald-700 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: ROUTE OPTIMIZER */}
      {subTab === "optimizer" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Left Panel: Places Search, Presets, Route Comparison & Save */}
          <div className="space-y-4 xl:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                  Origin & Destination
                </h3>
                <button
                  type="button"
                  onClick={handleSwapEndpoints}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ArrowLeftRight className="h-3 w-3" />
                  Swap
                </button>
              </div>

              <div className="mt-3.5 space-y-3.5">
                <IslamabadPlaceSearch
                  id="commute-origin"
                  label="Start Point (Islamabad / Rawalpindi)"
                  placeholder="Search sector, landmark, or society (e.g. Faizabad, DHA Phase 2)"
                  value={origin}
                  onSelect={setOrigin}
                />

                <IslamabadPlaceSearch
                  id="commute-destination"
                  label="Destination"
                  placeholder="Search office, sector, or airport (e.g. Blue Area, NUST H-12)"
                  value={destination}
                  onSelect={setDestination}
                />
              </div>

              {/* Quick Corridor Presets */}
              <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Quick Twin-City Corridor Pairs
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CORRIDOR_ROUTE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-emerald-600 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleComputeClick}
                disabled={isLoadingKey || computing || !origin || !destination}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {computing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Computing Live Traffic-Aware Routes...
                  </>
                ) : (
                  <>
                    <Navigation className="h-4 w-4" />
                    {hasApiKey
                      ? "Compute Traffic-Aware Routes & Bypasses"
                      : "Compute Demo Routes & ITP Bypasses"}
                  </>
                )}
              </button>

              {routeError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
                >
                  {routeError}
                </p>
              )}
            </div>

            {/* Computed Route Options Comparison */}
            {computedRoutes.length > 0 && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                    Live Routes Comparison ({computedRoutes.length})
                  </h3>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {hasApiKey ? "TRAFFIC_AWARE" : "DEMO SIMULATION"}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {computedRoutes.map((option) => {
                    const isSelected = option.index === selectedRouteIndex;
                    return (
                      <button
                        key={`${option.index}-${option.summary}`}
                        type="button"
                        onClick={() => setSelectedRouteIndex(option.index)}
                        className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/40"
                            : "border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-950 dark:text-white">
                              via {option.summary}
                            </p>
                            {option.labels.length > 0 && (
                              <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">
                                {option.labels.join(" · ")}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 text-right font-mono tabular-nums">
                            <p className="text-sm font-bold text-slate-950 dark:text-white">
                              {option.durationMin} min
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {option.distanceKm} km
                            </p>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2 font-mono text-[11px] tabular-nums dark:border-slate-800">
                          <span className="text-slate-600 dark:text-slate-400">
                            Free-flow: {option.staticDurationMin} min
                          </span>
                          <span
                            className={
                              option.trafficDelayMin >= 8
                                ? "font-semibold text-red-600 dark:text-red-400"
                                : option.trafficDelayMin >= 3
                                  ? "font-semibold text-amber-700 dark:text-amber-400"
                                  : "font-semibold text-emerald-700 dark:text-emerald-400"
                            }
                          >
                            {option.trafficDelayMin > 0
                              ? `+${option.trafficDelayMin} min traffic delay`
                              : "Clear flow"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Save to Cloud Firestore Form */}
                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                  <label
                    htmlFor="save-commute-label"
                    className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Save Selected Commute to Cloud Profile
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="save-commute-label"
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.routeLabelMax}
                      value={saveLabel}
                      onChange={(e) => setSaveLabel(e.target.value)}
                      placeholder="e.g. Morning Office Run (I-8 to Blue Area)"
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveCommute()}
                      disabled={savingRoute || !hasProfileDoc}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                    >
                      {savingRoute ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" />
                      )}
                      Save
                    </button>
                  </div>
                  {saveFeedback && (
                    <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {saveFeedback}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Interactive Route Comparison Map */}
          <div className="space-y-3 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                  <span className="h-2.5 w-5 rounded-full bg-emerald-600" />
                  Selected Route
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <span className="h-2.5 w-5 rounded-full bg-slate-500/70" />
                  Alternate Bypass
                </span>
              </div>

              <button
                type="button"
                onClick={() => setTrafficLayerOn((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  trafficLayerOn
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500/50 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Live Traffic {trafficLayerOn ? "ON" : "OFF"}
              </button>
            </div>

            {isLoadingKey ? (
              <MapsSessionLoadingNotice />
            ) : !hasApiKey ? (
              <IslamabadDemoMap
                mode="routes"
                scenario="am_rush"
                trafficLayerOn={trafficLayerOn}
                origin={origin}
                destination={destination}
                routes={demoRoutes}
                selectedRouteIndex={selectedRouteIndex}
                onSelectRouteIndex={setSelectedRouteIndex}
              />
            ) : (
              <div className="relative h-[440px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900 sm:h-[540px]">
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={ISLAMABAD_CENTER}
                  defaultZoom={12}
                  gestureHandling="greedy"
                  streetViewControl={false}
                  internalUsageAttributionIds={[
                    "gmp_mcp_codeassist_v1_aistudio",
                  ]}
                  className="h-full w-full"
                >
                  <RouteTrafficLayer enabled={trafficLayerOn} />
                  <RoutesMapRenderer
                    querySpec={activeQuery}
                    selectedRouteIndex={selectedRouteIndex}
                    onRoutesComputed={setComputedRoutes}
                    onLoadingChange={setComputing}
                    onErrorChange={setRouteError}
                  />
                </GoogleMap>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SAVED DAILY COMMUTES (CLOUD FIRESTORE) */}
      {subTab === "saved" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                Your Cloud-Synced Islamabad Commutes
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Stored securely under your Firebase account with one-click live
                traffic ETA checks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab("optimizer")}
              className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Plan New Commute
            </button>
          </div>

          {savedError && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
            >
              {savedError}
            </div>
          )}

          {savedLoading ? (
            <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-900">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600 dark:text-emerald-400" />
              <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                Loading your saved commutes...
              </span>
            </div>
          ) : savedRoutes.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <BookmarkCheck className="mx-auto h-7 w-7 text-slate-400" />
              <h4 className="mt-3 font-display text-sm font-bold text-slate-950 dark:text-white">
                No Saved Daily Commutes Yet
              </h4>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Compute a traffic-aware route in the Route Optimizer tab and
                save it here for one-click morning and evening checks.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {savedRoutes.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                        {item.label}
                      </h4>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        <Clock className="h-3.5 w-3.5" />
                        {item.lastDurationMin} min
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            From:
                          </span>{" "}
                          {item.originLabel}
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <RouteIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            To:
                          </span>{" "}
                          {item.destinationLabel}
                        </span>
                      </p>
                    </div>

                    <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                      Preferred Corridor: {item.preferredBypass}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleRunSavedRoute(item)}
                      disabled={isLoadingKey}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {hasApiKey ? "Run Live Route Check" : "Run Demo Route Check"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSavedRoute(item.id)}
                      disabled={deletingId === item.id}
                      aria-label={`Delete ${item.label}`}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-red-800 dark:hover:text-red-400"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: ITP DIVERSION PLAYBOOKS */}
      {subTab === "playbooks" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {ISLAMABAD_CORRIDORS.map((corridor) => (
            <div
              key={corridor.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      ITP Diversion Playbook
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-slate-950 dark:text-white">
                      {corridor.name}
                    </h3>
                  </div>
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                </div>

                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Primary Trigger:
                  </span>{" "}
                  {corridor.primaryBottleneck}
                </p>

                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Official Detour Sequence
                  </p>
                  {corridor.itpBypassRoutes.map((bypass, idx) => (
                    <p
                      key={bypass}
                      className="text-slate-600 dark:text-slate-300"
                    >
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        0{idx + 1}.
                      </span>{" "}
                      {bypass}
                    </p>
                  ))}
                </div>

                <p className="mt-3 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  Peak Alert Windows: {corridor.peakWindows}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2 pt-2">
                {onInspectCorridorOnMap && (
                  <button
                    type="button"
                    onClick={() => onInspectCorridorOnMap(corridor.id)}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Open on Live Map
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const preset =
                      CORRIDOR_ROUTE_PRESETS.find(
                        (p) => p.corridorMatchId === corridor.id
                      ) ?? CORRIDOR_ROUTE_PRESETS[0];
                    handleApplyPreset(preset);
                    setSubTab("optimizer");
                  }}
                  className="flex-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Load in Optimizer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
