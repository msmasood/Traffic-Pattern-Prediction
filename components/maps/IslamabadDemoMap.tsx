"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Compass,
  Minus,
  Plus,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  ISLAMABAD_CORRIDORS,
  type IslamabadCorridor,
  type TrafficScenarioId,
} from "@/lib/islamabad-corridors";
import type { DemoRoutePolylineOption } from "@/lib/islamabad-demo-routing";

export interface DemoVipGate {
  id: string;
  name: string;
  corridorId: string;
  coordinates: { lat: number; lng: number };
  normalStatus: "Open" | "Controlled";
  vipStatus: "Restricted" | "Authorized Only" | "Diverted";
  itpDiversion: string;
  notes: string;
}

interface IslamabadDemoMapProps {
  mode: "corridors" | "routes";
  scenario?: TrafficScenarioId;
  trafficLayerOn?: boolean;
  showVipGates?: boolean;
  mapStyle?: "roadmap" | "hybrid";
  selectedCorridorId?: string;
  vipGates?: DemoVipGate[];
  onSelectCorridor?: (corridor: IslamabadCorridor) => void;
  // Route mode props
  origin?: { lat: number; lng: number; label: string } | null;
  destination?: { lat: number; lng: number; label: string } | null;
  routes?: DemoRoutePolylineOption[];
  selectedRouteIndex?: number;
  onSelectRouteIndex?: (idx: number) => void;
}

// Accurate projection bounds covering Islamabad Capital Territory & Rawalpindi Twin-City
const BOUNDS = {
  minLat: 33.515,
  maxLat: 33.755,
  minLng: 72.84,
  maxLng: 73.17,
  width: 900,
  height: 560,
};

function projectPoint(lat: number, lng: number): { x: number; y: number } {
  const clampedLat = Math.max(BOUNDS.minLat, Math.min(BOUNDS.maxLat, lat));
  const clampedLng = Math.max(BOUNDS.minLng, Math.min(BOUNDS.maxLng, lng));
  const x =
    ((clampedLng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) *
    BOUNDS.width;
  const y =
    ((BOUNDS.maxLat - clampedLat) / (BOUNDS.maxLat - BOUNDS.minLat)) *
    BOUNDS.height;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

function pointsToSvgPath(points: Array<{ lat: number; lng: number }>): string {
  if (points.length === 0) return "";
  const projected = points.map((p) => projectPoint(p.lat, p.lng));
  if (projected.length === 2) {
    return `M ${projected[0].x} ${projected[0].y} L ${projected[1].x} ${projected[1].y}`;
  }
  let d = `M ${projected[0].x} ${projected[0].y}`;
  for (let i = 1; i < projected.length - 1; i++) {
    const curr = projected[i];
    const next = projected[i + 1];
    const midX = ((curr.x + next.x) / 2).toFixed(1);
    const midY = ((curr.y + next.y) / 2).toFixed(1);
    d += ` Q ${curr.x} ${curr.y}, ${midX} ${midY}`;
  }
  const last = projected[projected.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

// Real Islamabad arterial polyline geometry in WGS84 coordinates
const CORRIDOR_GEO_PATHS: Record<string, Array<{ lat: number; lng: number }>> = {
  "srinagar-highway": [
    { lat: 33.575, lng: 72.875 },
    { lat: 33.645, lng: 72.975 },
    { lat: 33.681, lng: 73.035 },
    { lat: 33.6938, lng: 73.0652 },
    { lat: 33.7136, lng: 73.1011 },
  ],
  "zero-point": [
    { lat: 33.7297, lng: 73.0372 },
    { lat: 33.712, lng: 73.052 },
    { lat: 33.6938, lng: 73.0652 },
    { lat: 33.6795, lng: 73.0745 },
  ],
  faizabad: [
    { lat: 33.635, lng: 73.066 },
    { lat: 33.6626, lng: 73.0847 },
    { lat: 33.688, lng: 73.095 },
    { lat: 33.7136, lng: 73.1011 },
  ],
  expressway: [
    { lat: 33.6938, lng: 73.0652 },
    { lat: 33.6626, lng: 73.0847 },
    { lat: 33.6288, lng: 73.1112 },
    { lat: 33.5994, lng: 73.1286 },
    { lat: 33.538, lng: 73.154 },
  ],
  "blue-area-red-zone": [
    { lat: 33.6967, lng: 73.0124 },
    { lat: 33.7104, lng: 73.0405 },
    { lat: 33.7182, lng: 73.0714 },
    { lat: 33.7294, lng: 73.0897 },
    { lat: 33.7263, lng: 73.0958 },
  ],
  "ijp-margalla-h8": [
    { lat: 33.649, lng: 72.972 },
    { lat: 33.6531, lng: 73.0352 },
    { lat: 33.6795, lng: 73.0631 },
    { lat: 33.6626, lng: 73.0847 },
  ],
};

function statusStroke(status: "Free Flow" | "Moderate" | "Heavy" | "Severe") {
  switch (status) {
    case "Severe":
      return "#ef4444";
    case "Heavy":
      return "#f59e0b";
    case "Moderate":
      return "#38bdf8";
    default:
      return "#10b981";
  }
}

export default function IslamabadDemoMap({
  mode,
  scenario = "am_rush",
  trafficLayerOn = true,
  showVipGates = true,
  mapStyle = "roadmap",
  selectedCorridorId = "faizabad",
  vipGates = [],
  onSelectCorridor,
  origin,
  destination,
  routes = [],
  selectedRouteIndex = 0,
  onSelectRouteIndex,
}: IslamabadDemoMapProps) {
  const prefersReducedMotion = useReducedMotion();
  const [zoom, setZoom] = useState(1);
  const [activeGateId, setActiveGateId] = useState<string | null>(null);
  const [activeCorridorPopoverId, setActiveCorridorPopoverId] = useState<
    string | null
  >(null);

  const activeGate = useMemo(
    () => vipGates.find((g) => g.id === activeGateId) ?? null,
    [vipGates, activeGateId]
  );

  const activeCorridor = useMemo(
    () =>
      ISLAMABAD_CORRIDORS.find((c) => c.id === activeCorridorPopoverId) ?? null,
    [activeCorridorPopoverId]
  );

  const isHybrid = mapStyle === "hybrid";

  // Dynamic viewBox centered on selected corridor when zoomed in
  const focusCenter = useMemo(() => {
    if (zoom <= 1.01) {
      return { x: BOUNDS.width / 2, y: BOUNDS.height / 2 };
    }
    if (mode === "routes" && origin && destination) {
      return projectPoint(
        (origin.lat + destination.lat) / 2,
        (origin.lng + destination.lng) / 2
      );
    }
    const corr =
      ISLAMABAD_CORRIDORS.find((c) => c.id === selectedCorridorId) ??
      ISLAMABAD_CORRIDORS[0];
    return projectPoint(corr.coordinates.lat, corr.coordinates.lng);
  }, [zoom, mode, origin, destination, selectedCorridorId]);

  const viewBox = useMemo(() => {
    const w = BOUNDS.width / zoom;
    const h = BOUNDS.height / zoom;
    const minX = Math.max(0, Math.min(BOUNDS.width - w, focusCenter.x - w / 2));
    const minY = Math.max(0, Math.min(BOUNDS.height - h, focusCenter.y - h / 2));
    return `${minX.toFixed(1)} ${minY.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }, [zoom, focusCenter]);

  const originPt = origin ? projectPoint(origin.lat, origin.lng) : null;
  const destPt = destination
    ? projectPoint(destination.lat, destination.lng)
    : null;

  return (
    <div
      className={`relative h-[440px] w-full overflow-hidden rounded-xl border sm:h-[560px] ${
        isHybrid
          ? "border-slate-700 bg-slate-950"
          : "border-slate-200 bg-[#0b1320] dark:border-slate-800"
      }`}
    >
      {/* Top-Left Interactive Demo Mode Label */}
      <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-sm">
          <Compass className="h-3.5 w-3.5 text-emerald-400" />
          <span>Interactive Islamabad Demo Map</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-mono text-[10px] text-emerald-300">
            No Billing Required
          </span>
        </div>
      </div>

      {/* Top-Right Zoom Controls */}
      <div className="absolute right-3 top-3 z-20 flex flex-col overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950/90 text-slate-200 shadow-md backdrop-blur-sm">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))))}
          aria-label="Zoom in"
          className="flex h-8 w-8 items-center justify-center border-b border-slate-800 hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
          aria-label="Zoom out"
          className="flex h-8 w-8 items-center justify-center border-b border-slate-800 hover:bg-slate-800"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          aria-label="Reset map overview"
          className="flex h-8 w-8 items-center justify-center text-[10px] font-mono font-semibold hover:bg-slate-800"
        >
          1x
        </button>
      </div>

      {/* Interactive WGS84 Projected Islamabad SVG Canvas */}
      <svg
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full select-none"
        role="img"
        aria-label="Interactive Islamabad and Rawalpindi traffic corridor and route demo map"
      >
        <defs>
          <linearGradient id="demoMargallaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={isHybrid ? "#14532d" : "#065f46"}
              stopOpacity="0.6"
            />
            <stop offset="100%" stopColor="#0b1320" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="demoLakeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#0369a1" stopOpacity="0.25" />
          </linearGradient>
          <pattern
            id="sectorGridPattern"
            width="45"
            height="45"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 45 0 L 0 0 0 45"
              fill="none"
              stroke={isHybrid ? "#1e293b" : "#1e293b"}
              strokeOpacity="0.55"
              strokeWidth="0.8"
            />
          </pattern>
        </defs>

        {/* Base Terrain Fill */}
        <rect
          x="0"
          y="0"
          width={BOUNDS.width}
          height={BOUNDS.height}
          fill={isHybrid ? "#0a1612" : "#0b1320"}
        />
        <rect
          x="0"
          y="0"
          width={BOUNDS.width}
          height={BOUNDS.height}
          fill="url(#sectorGridPattern)"
        />

        {/* Margalla Hills National Park Northern Ridge */}
        <path
          d="M 0 0 L 900 0 L 900 92 Q 740 62 590 84 Q 420 42 260 88 Q 120 68 0 112 Z"
          fill="url(#demoMargallaGrad)"
        />
        <path
          d="M 0 88 Q 140 52 280 74 Q 440 34 600 68 Q 755 44 900 72"
          fill="none"
          stroke="#10b981"
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
        <text
          x="26"
          y="36"
          fill="#6ee7b7"
          fillOpacity="0.72"
          fontSize="10"
          fontWeight="600"
          letterSpacing="0.12em"
        >
          MARGALLA HILLS NATIONAL PARK
        </text>

        {/* Rawal Lake (projected near 33.70, 73.13) */}
        <path
          d="M 744 106 C 786 92, 836 108, 846 144 C 854 176, 810 198, 768 188 C 734 178, 722 132, 744 106 Z"
          fill="url(#demoLakeGrad)"
          stroke="#38bdf8"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <text
          x="764"
          y="152"
          fill="#7dd3fc"
          fillOpacity="0.82"
          fontSize="9.5"
          fontWeight="600"
        >
          RAWAL LAKE
        </text>

        {/* Sector & City Reference Labels */}
        <g
          fill="#64748b"
          fontSize="10"
          fontFamily="monospace"
          fontWeight="500"
        >
          <text x={projectPoint(33.7297, 73.0372).x + 8} y={projectPoint(33.7297, 73.0372).y + 3}>
            Faisal Mosque
          </text>
          <text x={projectPoint(33.722, 73.058).x} y={projectPoint(33.722, 73.058).y}>
            F-7 / F-6
          </text>
          <text x={projectPoint(33.698, 73.012).x} y={projectPoint(33.698, 73.012).y}>
            F-10 / F-9 Park
          </text>
          <text x={projectPoint(33.688, 73.035).x} y={projectPoint(33.688, 73.035).y}>
            G-9 / G-8
          </text>
          <text x={projectPoint(33.644, 72.99).x} y={projectPoint(33.644, 72.99).y}>
            NUST H-12
          </text>
          <text x={projectPoint(33.598, 73.053).x} y={projectPoint(33.598, 73.053).y}>
            Saddar Rawalpindi
          </text>
          <text x={projectPoint(33.56, 72.852).x + 6} y={projectPoint(33.56, 72.852).y - 6}>
            ISB Airport (M-1)
          </text>
          <text x={projectPoint(33.533, 73.156).x - 75} y={projectPoint(33.533, 73.156).y}>
            DHA 2 / GT Rd
          </text>
        </g>

        {/* 6 Islamabad Arterial Corridors */}
        {ISLAMABAD_CORRIDORS.map((corridor) => {
          const geoPts = CORRIDOR_GEO_PATHS[corridor.id] ?? [corridor.coordinates];
          const pathD = pointsToSvgPath(geoPts);
          const metrics = corridor.scenarios[scenario];
          const stroke = trafficLayerOn ? statusStroke(metrics.status) : "#475569";
          const isSelected =
            mode === "corridors" && corridor.id === selectedCorridorId;
          const speedDuration =
            metrics.status === "Severe"
              ? 4.4
              : metrics.status === "Heavy"
                ? 3.0
                : metrics.status === "Moderate"
                  ? 2.0
                  : 1.3;

          const pinPt = projectPoint(
            corridor.coordinates.lat,
            corridor.coordinates.lng
          );

          return (
            <g
              key={corridor.id}
              onClick={() => {
                if (mode === "corridors") {
                  setActiveGateId(null);
                  setActiveCorridorPopoverId(corridor.id);
                  onSelectCorridor?.(corridor);
                }
              }}
              className={mode === "corridors" ? "cursor-pointer" : undefined}
            >
              {/* Selection Halo */}
              {isSelected && (
                <path
                  d={pathD}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity="0.28"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
              )}

              {/* Base Arterial Track */}
              <path
                d={pathD}
                fill="none"
                stroke={stroke}
                strokeOpacity={
                  mode === "routes"
                    ? trafficLayerOn
                      ? 0.35
                      : 0.2
                    : isSelected
                      ? 0.96
                      : 0.68
                }
                strokeWidth={mode === "routes" ? 4 : isSelected ? 6.5 : 4.5}
                strokeLinecap="round"
              />

              {/* Animated Traffic Stream Pulses */}
              {trafficLayerOn && !prefersReducedMotion && (
                <motion.path
                  d={pathD}
                  fill="none"
                  stroke="#f8fafc"
                  strokeOpacity={mode === "routes" ? 0.25 : isSelected ? 0.85 : 0.45}
                  strokeWidth={isSelected ? 2.2 : 1.4}
                  strokeLinecap="round"
                  strokeDasharray="6 18"
                  initial={{ strokeDashoffset: 0 }}
                  animate={{ strokeDashoffset: -48 }}
                  transition={{
                    repeat: Infinity,
                    ease: "linear",
                    duration: speedDuration,
                  }}
                />
              )}

              {/* Corridor Marker Node (in Corridor Intelligence mode) */}
              {mode === "corridors" && (
                <g transform={`translate(${pinPt.x}, ${pinPt.y})`}>
                  <circle
                    r={isSelected ? 8 : 6}
                    fill={stroke}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />
                  <g transform="translate(0, -16)">
                    <rect
                      x="-56"
                      y="-13"
                      width="112"
                      height="20"
                      rx="5"
                      fill={isSelected ? "#059669" : "#0f172a"}
                      fillOpacity="0.95"
                      stroke={isSelected ? "#6ee7b7" : stroke}
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      {corridor.shortName} · {metrics.avgSpeedKmh}
                    </text>
                  </g>
                </g>
              )}
            </g>
          );
        })}

        {/* VIP & Red Zone Checkpoints (Corridors Mode) */}
        {mode === "corridors" &&
          showVipGates &&
          vipGates.map((gate) => {
            const pt = projectPoint(gate.coordinates.lat, gate.coordinates.lng);
            const active = activeGateId === gate.id;
            return (
              <g
                key={gate.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveCorridorPopoverId(null);
                  setActiveGateId(gate.id);
                }}
                className="cursor-pointer"
              >
                <circle
                  r={active ? 7 : 5}
                  fill="#d97706"
                  stroke="#fef3c7"
                  strokeWidth="1.5"
                />
                <rect
                  x="8"
                  y="-10"
                  width="92"
                  height="18"
                  rx="4"
                  fill="#451a03"
                  fillOpacity="0.92"
                  stroke="#f59e0b"
                  strokeWidth="1"
                />
                <text
                  x="13"
                  y="2"
                  fill="#fef3c7"
                  fontSize="8.5"
                  fontWeight="600"
                >
                  {gate.name.split(" (")[0].slice(0, 16)}
                </text>
              </g>
            );
          })}

        {/* Route Comparison Polylines (Routes Mode) */}
        {mode === "routes" &&
          routes.map((route) => {
            const isSelected = route.index === selectedRouteIndex;
            const d = pointsToSvgPath(route.path);
            return (
              <g
                key={`${route.index}-${route.summary}`}
                onClick={() => onSelectRouteIndex?.(route.index)}
                className="cursor-pointer"
              >
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="18"
                />
                {isSelected && (
                  <path
                    d={d}
                    fill="none"
                    stroke="#10b981"
                    strokeOpacity="0.28"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                )}
                <path
                  d={d}
                  fill="none"
                  stroke={isSelected ? "#10b981" : "#94a3b8"}
                  strokeOpacity={isSelected ? 0.96 : 0.65}
                  strokeWidth={isSelected ? 6 : 4}
                  strokeDasharray={isSelected ? undefined : "7 5"}
                  strokeLinecap="round"
                />
                {isSelected && !prefersReducedMotion && (
                  <motion.path
                    d={d}
                    fill="none"
                    stroke="#ecfdf5"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeDasharray="6 16"
                    initial={{ strokeDashoffset: 0 }}
                    animate={{ strokeDashoffset: -44 }}
                    transition={{
                      repeat: Infinity,
                      ease: "linear",
                      duration: 1.8,
                    }}
                  />
                )}
              </g>
            );
          })}

        {/* Origin & Destination Markers (Routes Mode) */}
        {mode === "routes" && originPt && origin && (
          <g transform={`translate(${originPt.x}, ${originPt.y})`}>
            <circle
              r="9"
              fill="#059669"
              stroke="#ffffff"
              strokeWidth="2.5"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="9.5"
              fontWeight="700"
            >
              A
            </text>
            <rect
              x="13"
              y="-11"
              width="136"
              height="20"
              rx="4"
              fill="#0f172a"
              fillOpacity="0.94"
              stroke="#10b981"
              strokeWidth="1"
            />
            <text x="19" y="2" fill="#f8fafc" fontSize="9.5" fontWeight="600">
              {origin.label.slice(0, 22)}
            </text>
          </g>
        )}

        {mode === "routes" && destPt && destination && (
          <g transform={`translate(${destPt.x}, ${destPt.y})`}>
            <circle
              r="9"
              fill="#d97706"
              stroke="#ffffff"
              strokeWidth="2.5"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="9.5"
              fontWeight="700"
            >
              B
            </text>
            <rect
              x="13"
              y="-11"
              width="136"
              height="20"
              rx="4"
              fill="#0f172a"
              fillOpacity="0.94"
              stroke="#f59e0b"
              strokeWidth="1"
            />
            <text x="19" y="2" fill="#f8fafc" fontSize="9.5" fontWeight="600">
              {destination.label.slice(0, 22)}
            </text>
          </g>
        )}
      </svg>

      {/* Bottom Floating Inspector Card (Corridor or VIP Gate Popover) */}
      {mode === "corridors" && activeCorridor && (
        <div className="absolute bottom-3 left-3 right-3 z-20 max-w-sm rounded-xl border border-slate-700 bg-slate-950/95 p-3.5 text-slate-100 shadow-lg backdrop-blur-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-white">
                {activeCorridor.name}
              </p>
              <p className="text-[11px] text-slate-400">
                {activeCorridor.primaryBottleneck}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveCorridorPopoverId(null)}
              aria-label="Close corridor popover"
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2 flex items-center gap-3 font-mono text-[11px] tabular-nums text-emerald-300">
            <span>
              {activeCorridor.scenarios[scenario].avgSpeedKmh} km/h
            </span>
            <span>
              +{activeCorridor.scenarios[scenario].delayMinutes} min delay
            </span>
            <span className="font-semibold text-white">
              {activeCorridor.scenarios[scenario].status}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
            {activeCorridor.scenarios[scenario].activeAdvisory}
          </p>
        </div>
      )}

      {mode === "corridors" && activeGate && (
        <div className="absolute bottom-3 left-3 right-3 z-20 max-w-sm rounded-xl border border-amber-500/50 bg-slate-950/95 p-3.5 text-slate-100 shadow-lg backdrop-blur-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <p className="text-xs font-bold text-white">{activeGate.name}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveGateId(null)}
              aria-label="Close checkpoint popover"
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-amber-300">
            {scenario === "vip_protocol"
              ? `VIP Protocol Status: ${activeGate.vipStatus}`
              : `Standard Status: ${activeGate.normalStatus}`}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
            ITP Diversion: {activeGate.itpDiversion}
          </p>
        </div>
      )}

      {/* Subtle Bottom-Right Legend */}
      <div className="pointer-events-none absolute bottom-3 right-3 hidden items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/85 px-3 py-1.5 text-[10px] text-slate-300 backdrop-blur-sm sm:flex">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-xs bg-emerald-500" />
          Free Flow
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-xs bg-amber-500" />
          Heavy
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-xs bg-red-500" />
          Severe
        </span>
      </div>
    </div>
  );
}
