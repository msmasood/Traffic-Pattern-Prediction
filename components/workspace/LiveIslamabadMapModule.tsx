"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Crosshair,
  Layers,
  MapPin,
  Navigation,
  Radio,
  ShieldAlert,
} from "lucide-react";
import {
  ISLAMABAD_CORRIDORS,
  TRAFFIC_SCENARIOS,
  type IslamabadCorridor,
  type TrafficScenarioId,
} from "@/lib/islamabad-corridors";
import {
  MapsSessionLoadingNotice,
  useGoogleMapsStatus,
} from "@/components/maps/GoogleMapsShell";
import IslamabadDemoMap from "@/components/maps/IslamabadDemoMap";

type LiveMapSubTab = "live-map" | "vip-closures" | "bottleneck-radar";

interface RedZoneGate {
  id: string;
  name: string;
  corridorId: string;
  coordinates: { lat: number; lng: number };
  normalStatus: "Open" | "Controlled";
  vipStatus: "Restricted" | "Authorized Only" | "Diverted";
  itpDiversion: string;
  notes: string;
}

const ISLAMABAD_OVERVIEW = {
  lat: 33.6844,
  lng: 73.0479,
  zoom: 12,
};

const RED_ZONE_GATES: RedZoneGate[] = [
  {
    id: "express-chowk",
    name: "Express Chowk (Jinnah Ave Entry)",
    corridorId: "blue-area-red-zone",
    coordinates: { lat: 33.7294, lng: 73.0897 },
    normalStatus: "Controlled",
    vipStatus: "Restricted",
    itpDiversion: "Divert via Ayub Chowk (Marriott) or Margalla Road",
    notes:
      "Primary civilian entry to Constitution Avenue; first gate sealed during demonstrations or high-level delegations.",
  },
  {
    id: "nadra-chowk",
    name: "NADRA Chowk Gate",
    corridorId: "blue-area-red-zone",
    coordinates: { lat: 33.7263, lng: 73.0958 },
    normalStatus: "Controlled",
    vipStatus: "Restricted",
    itpDiversion: "Use Margalla Road northern perimeter or Serena bypass",
    notes:
      "Frequent rush-hour verification slowdowns for federal secretariat commuters.",
  },
  {
    id: "serena-chowk",
    name: "Serena / Dhokri Chowk",
    corridorId: "srinagar-highway",
    coordinates: { lat: 33.7136, lng: 73.1011 },
    normalStatus: "Open",
    vipStatus: "Diverted",
    itpDiversion: "Club Road south or Suhrawardy Road toward Zero Point",
    notes:
      "Convergence point of Srinagar Highway, Murree Road, and Diplomatic Enclave access.",
  },
  {
    id: "ayub-chowk",
    name: "Ayub Chowk (Marriott Perimeter)",
    corridorId: "blue-area-red-zone",
    coordinates: { lat: 33.7336, lng: 73.0867 },
    normalStatus: "Open",
    vipStatus: "Authorized Only",
    itpDiversion: "Designated ITP alternate entry for Red Zone pass holders",
    notes:
      "Retained as the controlled Red Zone corridor when Express & NADRA Chowk are closed.",
  },
  {
    id: "faizabad-loops",
    name: "Faizabad Interchange Loops",
    corridorId: "faizabad",
    coordinates: { lat: 33.6626, lng: 73.0847 },
    normalStatus: "Open",
    vipStatus: "Diverted",
    itpDiversion: "Ninth Avenue via I-8/I-9 or Old Airport Road / Rawal Rd",
    notes:
      "Primary Rawalpindi-Islamabad interchange; sensitive to security cordons and heavy-vehicle entry bans.",
  },
];

function TrafficLayerController({ enabled }: { enabled: boolean }) {
  const map = useMap();
  const mapsLib = useMapsLibrary("maps");
  const trafficLayerRef = useRef<google.maps.TrafficLayer | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;

    if (!trafficLayerRef.current) {
      trafficLayerRef.current = new mapsLib.TrafficLayer();
    }

    trafficLayerRef.current.setMap(enabled ? map : null);

    return () => {
      trafficLayerRef.current?.setMap(null);
    };
  }, [map, mapsLib, enabled]);

  return null;
}

function MapCameraController({
  lat,
  lng,
  zoom,
  nonce,
}: {
  lat: number;
  lng: number;
  zoom: number;
  nonce: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || nonce === 0) return;
    map.panTo({ lat, lng });
    map.setZoom(zoom);
  }, [map, lat, lng, zoom, nonce]);

  return null;
}

function getStatusAccent(status: "Free Flow" | "Moderate" | "Heavy" | "Severe") {
  switch (status) {
    case "Severe":
      return {
        dot: "bg-red-500",
        text: "text-red-600 dark:text-red-400",
        bar: "bg-red-500",
        pinBorder: "border-red-600",
      };
    case "Heavy":
      return {
        dot: "bg-amber-500",
        text: "text-amber-600 dark:text-amber-400",
        bar: "bg-amber-500",
        pinBorder: "border-amber-600",
      };
    case "Moderate":
      return {
        dot: "bg-amber-400",
        text: "text-amber-700 dark:text-amber-300",
        bar: "bg-amber-400",
        pinBorder: "border-amber-500",
      };
    default:
      return {
        dot: "bg-emerald-500",
        text: "text-emerald-700 dark:text-emerald-400",
        bar: "bg-emerald-500",
        pinBorder: "border-emerald-600",
      };
  }
}

interface LiveIslamabadMapModuleProps {
  initialCorridorId?: string;
  onLaunchDetour?: (corridorId: string) => void;
}

export default function LiveIslamabadMapModule({
  initialCorridorId = "faizabad",
  onLaunchDetour,
}: LiveIslamabadMapModuleProps) {
  const { hasApiKey, isLoadingKey } = useGoogleMapsStatus();

  const [subTab, setSubTab] = useState<LiveMapSubTab>("live-map");
  const [scenario, setScenario] = useState<TrafficScenarioId>("am_rush");
  const [trafficLayerOn, setTrafficLayerOn] = useState(true);
  const [showVipGates, setShowVipGates] = useState(true);
  const [mapTypeId, setMapTypeId] = useState<"roadmap" | "hybrid">("roadmap");

  const [selectedCorridorId, setSelectedCorridorId] =
    useState<string>(initialCorridorId);
  const [openInfoCorridorId, setOpenInfoCorridorId] = useState<string | null>(
    null
  );
  const [openGateId, setOpenGateId] = useState<string | null>(null);

  const [cameraTarget, setCameraTarget] = useState({
    lat: ISLAMABAD_OVERVIEW.lat,
    lng: ISLAMABAD_OVERVIEW.lng,
    zoom: ISLAMABAD_OVERVIEW.zoom,
    nonce: 0,
  });

  useEffect(() => {
    const matched = ISLAMABAD_CORRIDORS.find((c) => c.id === initialCorridorId);
    if (!matched) return;
    setSelectedCorridorId(matched.id);
    setCameraTarget((prev) => ({
      lat: matched.coordinates.lat,
      lng: matched.coordinates.lng,
      zoom: 13,
      nonce: prev.nonce + 1,
    }));
  }, [initialCorridorId]);

  const selectedCorridor: IslamabadCorridor = useMemo(
    () =>
      ISLAMABAD_CORRIDORS.find((c) => c.id === selectedCorridorId) ??
      ISLAMABAD_CORRIDORS[0],
    [selectedCorridorId]
  );

  const openInfoCorridor = useMemo(
    () =>
      openInfoCorridorId
        ? ISLAMABAD_CORRIDORS.find((c) => c.id === openInfoCorridorId) ?? null
        : null,
    [openInfoCorridorId]
  );

  const openGate = useMemo(
    () =>
      openGateId
        ? RED_ZONE_GATES.find((g) => g.id === openGateId) ?? null
        : null,
    [openGateId]
  );

  const activeScenarioMeta = useMemo(
    () =>
      TRAFFIC_SCENARIOS.find((s) => s.id === scenario) ?? TRAFFIC_SCENARIOS[0],
    [scenario]
  );

  const selectedMetrics = selectedCorridor.scenarios[scenario];
  const selectedAccent = getStatusAccent(selectedMetrics.status);

  const focusCoordinates = (lat: number, lng: number, zoom: number) => {
    setCameraTarget((prev) => ({
      lat,
      lng,
      zoom,
      nonce: prev.nonce + 1,
    }));
  };

  const handleJumpToCorridor = (corridor: IslamabadCorridor) => {
    setSelectedCorridorId(corridor.id);
    setOpenGateId(null);
    setOpenInfoCorridorId(corridor.id);
    setSubTab("live-map");
    focusCoordinates(corridor.coordinates.lat, corridor.coordinates.lng, 14);
  };

  const handleFocusGate = (gate: RedZoneGate) => {
    setSelectedCorridorId(gate.corridorId);
    setOpenInfoCorridorId(null);
    setOpenGateId(gate.id);
    setShowVipGates(true);
    setSubTab("live-map");
    focusCoordinates(gate.coordinates.lat, gate.coordinates.lng, 15);
  };

  const handleResetOverview = () => {
    setOpenInfoCorridorId(null);
    setOpenGateId(null);
    focusCoordinates(
      ISLAMABAD_OVERVIEW.lat,
      ISLAMABAD_OVERVIEW.lng,
      ISLAMABAD_OVERVIEW.zoom
    );
  };

  return (
    <div className="space-y-5">
      {/* Module Header & Sub-Tab Navigation */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Module 01 · Google Maps Platform Live Traffic Layer
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
            Live Islamabad Map & Corridor Intelligence
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Inspect real-time arterial speeds, Red Zone checkpoints, and peak
            bottleneck risk across Islamabad & Rawalpindi.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Live map views"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: "live-map", label: "Live Traffic Map" },
              { id: "vip-closures", label: "VIP & Red Zone Closures" },
              { id: "bottleneck-radar", label: "Bottleneck Radar" },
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

      {/* Scenario Strip (Shared across sub-tabs) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Overlay Scenario:
          </span>
          {TRAFFIC_SCENARIOS.map((item) => {
            const active = scenario === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScenario(item.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-slate-900 text-white dark:bg-emerald-700"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {activeScenarioMeta.timeLabel}
        </p>
      </div>

      {/* SUB-TAB 1: LIVE TRAFFIC MAP */}
      {subTab === "live-map" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Primary Interactive Google Map */}
          <div className="space-y-3 xl:col-span-8">
            {/* Map Controls & Quick Sector Jumps */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleResetOverview}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Overview
                </button>
                {ISLAMABAD_CORRIDORS.map((corridor) => {
                  const active = selectedCorridorId === corridor.id;
                  return (
                    <button
                      key={corridor.id}
                      type="button"
                      onClick={() => handleJumpToCorridor(corridor)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "bg-emerald-700 text-white"
                          : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      }`}
                    >
                      {corridor.shortName}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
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

                <button
                  type="button"
                  onClick={() => setShowVipGates((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    showVipGates
                      ? "border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-500/50 dark:bg-amber-950/50 dark:text-amber-300"
                      : "border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  VIP Gates
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setMapTypeId((prev) =>
                      prev === "roadmap" ? "hybrid" : "roadmap"
                    )
                  }
                  className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {mapTypeId === "roadmap" ? "Satellite Hybrid" : "Roadmap"}
                </button>
              </div>
            </div>

            {/* Live Google Map Canvas (explicit height for CF2 + mapId for CF9) or Interactive Demo Map */}
            {isLoadingKey ? (
              <MapsSessionLoadingNotice />
            ) : !hasApiKey ? (
              <IslamabadDemoMap
                mode="corridors"
                scenario={scenario}
                trafficLayerOn={trafficLayerOn}
                showVipGates={showVipGates}
                mapStyle={mapTypeId}
                selectedCorridorId={selectedCorridorId}
                vipGates={RED_ZONE_GATES}
                onSelectCorridor={(corridor) => handleJumpToCorridor(corridor)}
              />
            ) : (
              <div className="relative h-[440px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900 sm:h-[560px]">
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={{
                    lat: ISLAMABAD_OVERVIEW.lat,
                    lng: ISLAMABAD_OVERVIEW.lng,
                  }}
                  defaultZoom={ISLAMABAD_OVERVIEW.zoom}
                  mapTypeId={mapTypeId}
                  gestureHandling="greedy"
                  streetViewControl={false}
                  mapTypeControl={false}
                  internalUsageAttributionIds={[
                    "gmp_mcp_codeassist_v1_aistudio",
                  ]}
                  className="h-full w-full"
                >
                  <TrafficLayerController enabled={trafficLayerOn} />
                  <MapCameraController
                    lat={cameraTarget.lat}
                    lng={cameraTarget.lng}
                    zoom={cameraTarget.zoom}
                    nonce={cameraTarget.nonce}
                  />

                  {/* 6 Islamabad Corridor AdvancedMarkers */}
                  {ISLAMABAD_CORRIDORS.map((corridor) => {
                    const metrics = corridor.scenarios[scenario];
                    const accent = getStatusAccent(metrics.status);
                    const isSelected = corridor.id === selectedCorridorId;

                    return (
                      <AdvancedMarker
                        key={corridor.id}
                        position={corridor.coordinates}
                        title={`${corridor.name} — ${metrics.status} (${metrics.avgSpeedKmh} km/h)`}
                        onClick={() => handleJumpToCorridor(corridor)}
                      >
                        <div
                          className={`flex items-center gap-1.5 rounded-lg border-2 bg-slate-950/95 px-2.5 py-1 text-white shadow-md transition-transform ${
                            isSelected
                              ? "scale-105 border-emerald-400"
                              : accent.pinBorder
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${accent.dot}`}
                          />
                          <span className="whitespace-nowrap text-[11px] font-semibold">
                            {corridor.shortName}
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-slate-300">
                            {metrics.avgSpeedKmh}
                          </span>
                        </div>
                      </AdvancedMarker>
                    );
                  })}

                  {/* Red Zone / VIP Checkpoints */}
                  {showVipGates &&
                    RED_ZONE_GATES.map((gate) => (
                      <AdvancedMarker
                        key={gate.id}
                        position={gate.coordinates}
                        title={gate.name}
                        onClick={() => handleFocusGate(gate)}
                      >
                        <div className="flex items-center gap-1 rounded-md border border-amber-400 bg-amber-950/95 px-2 py-1 text-[10px] font-semibold text-amber-100 shadow">
                          <ShieldAlert className="h-3 w-3 text-amber-400" />
                          <span className="whitespace-nowrap">
                            {gate.name.split(" (")[0]}
                          </span>
                        </div>
                      </AdvancedMarker>
                    ))}

                  {/* Corridor InfoWindow */}
                  {openInfoCorridor && (
                    <InfoWindow
                      position={openInfoCorridor.coordinates}
                      onCloseClick={() => setOpenInfoCorridorId(null)}
                    >
                      <div className="max-w-[240px] p-1 text-slate-900">
                        <p className="text-xs font-bold text-slate-950">
                          {openInfoCorridor.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          {openInfoCorridor.primaryBottleneck}
                        </p>
                        <div className="mt-2 flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-800">
                          <span>
                            {openInfoCorridor.scenarios[scenario].avgSpeedKmh}{" "}
                            km/h
                          </span>
                          <span>
                            +{openInfoCorridor.scenarios[scenario].delayMinutes}{" "}
                            min
                          </span>
                          <span className="font-semibold">
                            {openInfoCorridor.scenarios[scenario].status}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-snug text-slate-700">
                          {openInfoCorridor.scenarios[scenario].activeAdvisory}
                        </p>
                      </div>
                    </InfoWindow>
                  )}

                  {/* VIP Gate InfoWindow */}
                  {openGate && (
                    <InfoWindow
                      position={openGate.coordinates}
                      onCloseClick={() => setOpenGateId(null)}
                    >
                      <div className="max-w-[240px] p-1 text-slate-900">
                        <p className="text-xs font-bold text-slate-950">
                          {openGate.name}
                        </p>
                        <p className="mt-1 text-[11px] font-semibold text-amber-800">
                          {scenario === "vip_protocol"
                            ? `Protocol Status: ${openGate.vipStatus}`
                            : `Standard Status: ${openGate.normalStatus}`}
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-slate-700">
                          ITP Diversion: {openGate.itpDiversion}
                        </p>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </div>
            )}
          </div>

          {/* Right-Side Corridor Telemetry Inspector */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 xl:col-span-4">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Selected Arterial Corridor
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold text-slate-950 dark:text-white">
                    {selectedCorridor.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {selectedCorridor.sectors}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-xs font-bold ${selectedAccent.text}`}
                >
                  {selectedMetrics.status}
                </span>
              </div>

              {/* Numeric Telemetry Triad */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Index
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-950 dark:text-white">
                    {selectedMetrics.congestionIndex}
                    <span className="text-xs font-normal text-slate-500">
                      /100
                    </span>
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Avg Speed
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-950 dark:text-white">
                    {selectedMetrics.avgSpeedKmh}
                    <span className="ml-0.5 text-[11px] font-normal text-slate-500">
                      km/h
                    </span>
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Delay
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-700 dark:text-amber-400">
                    +{selectedMetrics.delayMinutes}
                    <span className="ml-0.5 text-[11px] font-normal text-slate-500">
                      min
                    </span>
                  </p>
                </div>
              </div>

              {/* Active Scenario Advisory */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                  <Radio className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Corridor Advisory ({activeScenarioMeta.label})
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedMetrics.activeAdvisory}
                </p>
                <p className="mt-2 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  Peak Windows: {selectedCorridor.peakWindows}
                </p>
              </div>

              {/* Official ITP Bypass Routes */}
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Recommended ITP Bypass Corridors
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {selectedCorridor.itpBypassRoutes.map((route) => (
                    <li key={route} className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{route}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Structural Root Causes */}
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Primary Friction Drivers
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {selectedCorridor.rootCauses.map((cause) => (
                    <li key={cause}>· {cause}</li>
                  ))}
                </ul>
              </div>
            </div>

            {onLaunchDetour && (
              <button
                type="button"
                onClick={() => onLaunchDetour(selectedCorridor.id)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
              >
                <Navigation className="h-3.5 w-3.5" />
                Plan Detour Around {selectedCorridor.shortName}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: VIP & RED ZONE CLOSURES */}
      {subTab === "vip-closures" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <div>
                <p className="text-xs font-bold text-amber-950 dark:text-amber-200">
                  Islamabad Traffic Police (ITP FM 92.4) Red Zone & Protocol
                  Reference
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/80">
                  During diplomatic visits, state convoys, or public gatherings,
                  Srinagar Highway and Constitution Avenue gates transition to
                  rolling closures. Use the matrix below to jump directly to
                  each checkpoint on the live map.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Checkpoint</th>
                    <th className="px-4 py-3 font-semibold">
                      {scenario === "vip_protocol"
                        ? "VIP Protocol Status"
                        : "Baseline Status"}
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      Official ITP Diversion
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      Operational Notes
                    </th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Map Focus
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {RED_ZONE_GATES.map((gate) => {
                    const isVip = scenario === "vip_protocol";
                    const statusLabel = isVip
                      ? gate.vipStatus
                      : gate.normalStatus;
                    const statusTone =
                      statusLabel === "Restricted" || statusLabel === "Diverted"
                        ? "text-red-600 dark:text-red-400"
                        : statusLabel === "Authorized Only" ||
                            statusLabel === "Controlled"
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-emerald-700 dark:text-emerald-400";
                    return (
                      <tr
                        key={gate.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-3.5 font-semibold text-slate-950 dark:text-white">
                          {gate.name}
                          <span className="mt-0.5 block font-mono text-[11px] font-normal tabular-nums text-slate-500 dark:text-slate-400">
                            {gate.coordinates.lat.toFixed(4)},{" "}
                            {gate.coordinates.lng.toFixed(4)}
                          </span>
                        </td>
                        <td className={`px-4 py-3.5 font-semibold ${statusTone}`}>
                          {statusLabel}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-slate-800 dark:text-slate-200">
                          {gate.itpDiversion}
                        </td>
                        <td className="max-w-xs px-4 py-3.5 text-slate-600 dark:text-slate-400">
                          {gate.notes}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleFocusGate(gate)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Crosshair className="h-3.5 w-3.5" />
                            Locate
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

      {/* SUB-TAB 3: BOTTLENECK RADAR */}
      {subTab === "bottleneck-radar" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ISLAMABAD_CORRIDORS.map((corridor) => {
            const metrics = corridor.scenarios[scenario];
            const accent = getStatusAccent(metrics.status);
            return (
              <div
                key={corridor.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                        {corridor.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {corridor.sectors}
                      </p>
                    </div>
                    <span className={`text-xs font-bold ${accent.text}`}>
                      {metrics.status}
                    </span>
                  </div>

                  {/* Congestion Index Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Congestion Index
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-950 dark:text-white">
                        {metrics.congestionIndex}/100
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${accent.bar}`}
                        style={{ width: `${metrics.congestionIndex}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3 font-mono text-xs tabular-nums dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">
                      {metrics.avgSpeedKmh} km/h avg
                    </span>
                    <span className="text-amber-700 dark:text-amber-400">
                      +{metrics.delayMinutes} min delay
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {corridor.lengthKm} km
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {metrics.activeAdvisory}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleJumpToCorridor(corridor)}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Inspect on Map
                  </button>
                  {onLaunchDetour && (
                    <button
                      type="button"
                      onClick={() => onLaunchDetour(corridor.id)}
                      className="flex-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Plan Detour
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
