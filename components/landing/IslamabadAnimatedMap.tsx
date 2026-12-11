"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Navigation,
  Clock,
} from "lucide-react";
import {
  ISLAMABAD_CORRIDORS,
  TRAFFIC_SCENARIOS,
  type TrafficScenarioId,
  type CorridorScenarioMetrics,
} from "@/lib/islamabad-corridors";

function getStatusColor(status: CorridorScenarioMetrics["status"]): {
  stroke: string;
  textClass: string;
  barClass: string;
} {
  switch (status) {
    case "Free Flow":
      return {
        stroke: "#047857",
        textClass: "text-emerald-700",
        barClass: "bg-emerald-600",
      };
    case "Moderate":
      return {
        stroke: "#0284c7",
        textClass: "text-sky-700",
        barClass: "bg-sky-600",
      };
    case "Heavy":
      return {
        stroke: "#d97706",
        textClass: "text-amber-700",
        barClass: "bg-amber-600",
      };
    case "Severe":
      return {
        stroke: "#dc2626",
        textClass: "text-red-700",
        barClass: "bg-red-600",
      };
  }
}

export default function IslamabadAnimatedMap() {
  const [scenario, setScenario] = useState<TrafficScenarioId>("am_rush");
  const [selectedId, setSelectedId] = useState<string>("faizabad");
  const prefersReducedMotion = useReducedMotion();

  const activeScenario = useMemo(
    () => TRAFFIC_SCENARIOS.find((s) => s.id === scenario) ?? TRAFFIC_SCENARIOS[0],
    [scenario]
  );

  const selectedCorridor = useMemo(
    () =>
      ISLAMABAD_CORRIDORS.find((c) => c.id === selectedId) ??
      ISLAMABAD_CORRIDORS[0],
    [selectedId]
  );

  const selectedMetrics = selectedCorridor.scenarios[scenario];
  const selectedColors = getStatusColor(selectedMetrics.status);

  return (
    <section
      id="interactive-map"
      className="border-y border-slate-200 bg-white py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Scenario Selector */}
        <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-emerald-700">
              Interactive Islamabad Arterial Model
            </p>
            <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Simulate Islamabad’s six critical traffic corridors
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Switch between daily rush periods and VIP security protocols, then
              select any corridor on the Doxiadis sector grid to inspect delay
              patterns and official ITP diversion bypasses.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Islamabad traffic time scenarios"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
          >
            {TRAFFIC_SCENARIOS.map((item) => {
              const isActive = item.id === scenario;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setScenario(item.id)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                    isActive
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 12-Col Interactive Map + Inspector */}
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Animated Islamabad Vector Corridor Map */}
          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 p-5 text-slate-100 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-emerald-400" />
                <span className="font-medium text-white">
                  Islamabad–Rawalpindi Arterial Grid
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-300">
                  {activeScenario.timeLabel}
                </span>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-4 rounded-xs bg-emerald-600" />
                  Free Flow
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-4 rounded-xs bg-amber-500" />
                  Heavy
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-4 rounded-xs bg-red-600" />
                  Severe
                </span>
              </div>
            </div>

            <div className="relative w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-900/90">
              <svg
                viewBox="0 0 820 530"
                className="h-auto w-full select-none"
                role="img"
                aria-label="Interactive animated map of Islamabad traffic corridors including Srinagar Highway, Zero Point, Faizabad, Expressway, Blue Area, and IJP Road"
              >
                <defs>
                  <linearGradient id="margallaSlope" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#065f46" stopOpacity="0.48" />
                    <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="rawalLake" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0369a1" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.18" />
                  </linearGradient>
                </defs>

                {/* Margalla Hills Topographic Northern Backdrop */}
                <path
                  d="M 0 0 L 820 0 L 820 112 Q 690 88 575 104 Q 445 70 315 98 Q 165 74 0 118 Z"
                  fill="url(#margallaSlope)"
                />
                <path
                  d="M 0 86 Q 170 46 315 74 Q 450 40 580 78 Q 705 56 820 82"
                  fill="none"
                  stroke="#047857"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                />
                <text
                  x="38"
                  y="44"
                  fill="#6ee7b7"
                  fillOpacity="0.85"
                  fontSize="11"
                  fontWeight="600"
                  letterSpacing="0.08em"
                >
                  MARGALLA HILLS NATIONAL PARK
                </text>

                {/* Planned Doxiadis Sector Grid Lines */}
                <g stroke="#334155" strokeOpacity="0.45" strokeWidth="1">
                  {/* Horizontal sector avenues */}
                  <line x1="80" y1="145" x2="660" y2="145" />
                  <line x1="80" y1="215" x2="660" y2="215" />
                  <line x1="80" y1="285" x2="640" y2="285" />
                  <line x1="110" y1="355" x2="600" y2="355" />
                  {/* Vertical sector avenues (11th, 10th, 9th, 7th, Faisal Ave) */}
                  <line x1="165" y1="115" x2="165" y2="415" />
                  <line x1="265" y1="110" x2="265" y2="415" />
                  <line x1="365" y1="108" x2="365" y2="405" />
                  <line x1="465" y1="108" x2="465" y2="395" />
                  <line x1="565" y1="112" x2="565" y2="375" />
                </g>

                {/* Sector Labels */}
                <g fill="#64748b" fontSize="11" fontFamily="monospace">
                  <text x="195" y="138">E-11</text>
                  <text x="298" y="138">F-10</text>
                  <text x="398" y="138">F-8</text>
                  <text x="498" y="138">F-7</text>
                  <text x="588" y="138">F-6 / RED ZONE</text>
                  <text x="298" y="206">G-10</text>
                  <text x="398" y="206">G-8</text>
                  <text x="498" y="206">G-7</text>
                  <text x="398" y="338">H-8 HUB</text>
                  <text x="494" y="346">I-8</text>
                  <text x="100" y="336">M-1 / AIRPORT →</text>
                  <text x="598" y="458">RAWALPINDI / KORAL</text>
                </g>

                {/* Rawal Lake */}
                <path
                  d="M 672 232 C 718 212, 772 224, 788 262 C 798 294, 756 322, 712 316 C 674 310, 650 264, 672 232 Z"
                  fill="url(#rawalLake)"
                  stroke="#0284c7"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                <text
                  x="694"
                  y="278"
                  fill="#7dd3fc"
                  fillOpacity="0.85"
                  fontSize="10"
                  fontWeight="600"
                >
                  RAWAL LAKE
                </text>

                {/* Faisal Mosque Landmark Marker */}
                <g transform="translate(465, 108)">
                  <polygon points="0,-10 9,5 -9,5" fill="#e2e8f0" fillOpacity="0.9" />
                  <text x="14" y="4" fill="#cbd5e1" fontSize="10" fontWeight="500">
                    Faisal Mosque
                  </text>
                </g>

                {/* Interactive Animated Arterial Corridors */}
                {ISLAMABAD_CORRIDORS.map((corridor) => {
                  const m = corridor.scenarios[scenario];
                  const colors = getStatusColor(m.status);
                  const isSelected = corridor.id === selectedId;
                  const flowDuration =
                    m.status === "Severe"
                      ? 4.2
                      : m.status === "Heavy"
                        ? 2.8
                        : m.status === "Moderate"
                          ? 1.9
                          : 1.3;

                  return (
                    <g
                      key={corridor.id}
                      onClick={() => setSelectedId(corridor.id)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect ${corridor.name}, status ${m.status}`}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedId(corridor.id);
                        }
                      }}
                    >
                      {/* Wide invisible click target */}
                      <path
                        d={corridor.svgPath}
                        fill="none"
                        stroke="transparent"
                        strokeWidth="26"
                      />

                      {/* Selection glow halo */}
                      {isSelected && (
                        <path
                          d={corridor.svgPath}
                          fill="none"
                          stroke={colors.stroke}
                          strokeOpacity="0.32"
                          strokeWidth="15"
                          strokeLinecap="round"
                        />
                      )}

                      {/* Base corridor track */}
                      <path
                        d={corridor.svgPath}
                        fill="none"
                        stroke={colors.stroke}
                        strokeOpacity={isSelected ? 0.95 : 0.6}
                        strokeWidth={isSelected ? 6.5 : 4.5}
                        strokeLinecap="round"
                      />

                      {/* Animated traffic stream pulses */}
                      {!prefersReducedMotion && (
                        <motion.path
                          d={corridor.svgPath}
                          fill="none"
                          stroke="#f8fafc"
                          strokeOpacity={isSelected ? 0.85 : 0.45}
                          strokeWidth={isSelected ? 2.2 : 1.5}
                          strokeLinecap="round"
                          strokeDasharray="6 18"
                          initial={{ strokeDashoffset: 0 }}
                          animate={{ strokeDashoffset: -48 }}
                          transition={{
                            repeat: Infinity,
                            ease: "linear",
                            duration: flowDuration,
                          }}
                        />
                      )}

                      {/* Corridor Node & Interactive Label */}
                      <circle
                        cx={corridor.labelPoint.x}
                        cy={corridor.labelPoint.y}
                        r={isSelected ? 7.5 : 5.5}
                        fill={colors.stroke}
                        stroke="#ffffff"
                        strokeWidth={isSelected ? 2.5 : 1.5}
                      />
                      <g
                        transform={`translate(${corridor.labelPoint.x}, ${
                          corridor.labelPoint.y - 14
                        })`}
                      >
                        <rect
                          x="-52"
                          y="-15"
                          width="104"
                          height="20"
                          rx="4"
                          fill={isSelected ? "#ffffff" : "#0f172a"}
                          fillOpacity={isSelected ? 0.98 : 0.88}
                          stroke={isSelected ? colors.stroke : "#334155"}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="-2"
                          textAnchor="middle"
                          fill={isSelected ? "#0f172a" : "#e2e8f0"}
                          fontSize="10"
                          fontWeight="600"
                        >
                          {corridor.shortName}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              {activeScenario.summary}
            </p>
          </div>

          {/* Right Column: Corridor Telemetry & ITP Bypass Inspector */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-6 lg:col-span-5">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {selectedCorridor.sectors}
                  </p>
                  <h3 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                    {selectedCorridor.name}
                  </h3>
                </div>
                <div className={`text-right text-xs font-semibold ${selectedColors.textClass}`}>
                  <span>{selectedMetrics.status}</span>
                  <div className="font-mono text-lg font-bold tabular-nums text-slate-900">
                    {selectedMetrics.congestionIndex}/100
                  </div>
                </div>
              </div>

              <p className="mt-3 text-sm text-slate-700">
                Primary bottleneck:{" "}
                <strong className="font-semibold text-slate-900">
                  {selectedCorridor.primaryBottleneck}
                </strong>
              </p>

              {/* Tabular Numeric Metrics Strip */}
              <div className="mt-5 grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 py-4">
                <div className="pr-3">
                  <p className="text-xs text-slate-500">Avg Speed</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                    {selectedMetrics.avgSpeedKmh}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      km/h
                    </span>
                  </p>
                </div>
                <div className="px-3">
                  <p className="text-xs text-slate-500">Added Delay</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                    +{selectedMetrics.delayMinutes}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      min
                    </span>
                  </p>
                </div>
                <div className="pl-3">
                  <p className="text-xs text-slate-500">Corridor Span</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                    {selectedCorridor.lengthKm}{" "}
                    <span className="text-xs font-normal text-slate-500">km</span>
                  </p>
                </div>
              </div>

              {/* Active Scenario Advisory */}
              <div className="mt-5 flex items-start gap-2.5 text-sm text-slate-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p className="leading-relaxed">{selectedMetrics.activeAdvisory}</p>
              </div>

              {/* Official ITP Diversion Playbooks */}
              <div className="mt-6">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <Navigation className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Recommended ITP Bypass Routes</span>
                </div>
                <ul className="mt-2.5 space-y-2 text-sm text-slate-600">
                  {selectedCorridor.itpBypassRoutes.map((route) => (
                    <li key={route} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-700"
                      />
                      <span>{route}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 24-Hour Diurnal Load Micro-Chart */}
            <div className="mt-6 border-t border-slate-200 pt-5">
              <div className="mb-2.5 flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                  Typical 24-Hour Diurnal Profile
                </span>
                <span className="font-mono tabular-nums">
                  {selectedCorridor.peakWindows}
                </span>
              </div>

              <div
                className="flex h-16 items-end gap-1"
                aria-label="24-hour traffic intensity bar profile"
              >
                {selectedCorridor.hourlyProfile.map((val, hour) => {
                  const barColor =
                    val >= 85
                      ? "bg-red-600"
                      : val >= 70
                        ? "bg-amber-500"
                        : "bg-emerald-600";
                  return (
                    <div
                      key={hour}
                      title={`${String(hour).padStart(2, "0")}:00 — Index ${val}/100`}
                      className={`flex-1 rounded-t-xs transition-all duration-200 ${barColor}`}
                      style={{ height: `${Math.max(12, val)}%` }}
                    />
                  );
                })}
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[10px] tabular-nums text-slate-500">
                <span>00:00</span>
                <span>08:00 AM</span>
                <span>02:00 PM</span>
                <span>06:00 PM</span>
                <span>23:00</span>
              </div>

              {/* Corridor quick selector list for keyboard/mobile accessibility */}
              <div className="mt-5 flex flex-wrap gap-1.5 border-t border-slate-200 pt-4">
                {ISLAMABAD_CORRIDORS.map((c) => {
                  const active = c.id === selectedId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedId(c.id)}
                      className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                        active
                          ? "bg-slate-900 text-white"
                          : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {c.shortName}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 border-t border-slate-200 pt-4">
                <Link
                  href={`/dashboard?module=live-map&corridor=${selectedCorridor.id}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-emerald-800"
                >
                  Open {selectedCorridor.shortName} in Live Google Map
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
