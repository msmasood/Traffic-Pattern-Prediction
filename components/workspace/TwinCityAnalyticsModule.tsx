"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  collection,
  getDocs,
  limit,
  query,
  where,
} from "firebase/firestore";
import {
  BarChart3,
  Bus,
  Download,
  FileSpreadsheet,
  Loader2,
  TrendingDown,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import type { ForecastRunDoc, TrafficIncidentDoc } from "@/lib/firestore-types";
import { ISLAMABAD_CORRIDORS } from "@/lib/islamabad-corridors";
import { useFirebase } from "@/components/providers/FirebaseProvider";

type AnalyticsSubTab = "reliability" | "transit-relief" | "export";

/**
 * Escapes CSV cells safely per RFC-4180 and neutralizes spreadsheet formula
 * injection when opening exports in Excel or Google Sheets.
 */
function escapeCsvCell(value: unknown): string {
  let str = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsvFile(filename: string, headers: string[], rows: unknown[][]) {
  const csvLines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  const blob = new Blob([csvLines.join("\r\n") + "\r\n"], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

const TRANSIT_LINES = [
  {
    name: "Rawalpindi–Islamabad Metro Bus (Red Line)",
    corridor: "Saddar → Faizabad → Zero Point → Blue Area → Pak Secretariat",
    dailyRiders: 112000,
    carsDisplacedPeakHr: 2950,
    corridorReliefPct: 19,
  },
  {
    name: "Orange Line (Peshawar Mor – New Airport)",
    corridor: "G-9 Peshawar Mor → G-13 → Srinagar Highway → IIAP",
    dailyRiders: 16500,
    carsDisplacedPeakHr: 640,
    corridorReliefPct: 11,
  },
  {
    name: "Green & Blue Lines (Bhara Kahu & Koral Feeders)",
    corridor: "Bhara Kahu → Serena / Koral → Expressway → PIMS",
    dailyRiders: 18200,
    carsDisplacedPeakHr: 780,
    corridorReliefPct: 13,
  },
  {
    name: "CDA Electric Bus (EV) Sector Network",
    corridor: "NUST H-12 · F-10 · G-11 · Diplomatic & Blue Area Loops",
    dailyRiders: 14800,
    carsDisplacedPeakHr: 520,
    corridorReliefPct: 9,
  },
];

export default function TwinCityAnalyticsModule() {
  const { user } = useFirebase();

  const [subTab, setSubTab] = useState<AnalyticsSubTab>("reliability");
  const [evShiftPercent, setEvShiftPercent] = useState<number>(15);
  const [exportingCloud, setExportingCloud] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const reliabilityChartData = useMemo(() => {
    return ISLAMABAD_CORRIDORS.map((c) => ({
      name: c.shortName,
      amRush: c.scenarios.am_rush.congestionIndex,
      midday: c.scenarios.midday.congestionIndex,
      pmPeak: c.scenarios.pm_peak.congestionIndex,
      vipProtocol: c.scenarios.vip_protocol.congestionIndex,
      amSpeed: c.scenarios.am_rush.avgSpeedKmh,
      pmSpeed: c.scenarios.pm_peak.avgSpeedKmh,
      bufferMinutes: Math.round(
        (c.scenarios.pm_peak.delayMinutes + c.scenarios.vip_protocol.delayMinutes) /
          2
      ),
    }));
  }, []);

  const transitTotals = useMemo(() => {
    const baseDailyRiders = TRANSIT_LINES.reduce(
      (sum, l) => sum + l.dailyRiders,
      0
    );
    const baseCarsDisplaced = TRANSIT_LINES.reduce(
      (sum, l) => sum + l.carsDisplacedPeakHr,
      0
    );
    const projectedExtraCarsRemoved = Math.round(
      baseCarsDisplaced * (evShiftPercent / 100) * 1.4
    );
    const projectedDelaySavingsMin = Number(
      (evShiftPercent * 0.42).toFixed(1)
    );
    return {
      baseDailyRiders,
      baseCarsDisplaced,
      projectedExtraCarsRemoved,
      projectedDelaySavingsMin,
    };
  }, [evShiftPercent]);

  const handleExportCorridorBenchmarks = () => {
    const headers = [
      "corridor_id",
      "corridor_name",
      "sectors",
      "length_km",
      "peak_windows",
      "am_congestion_index",
      "am_avg_speed_kmh",
      "am_delay_min",
      "pm_congestion_index",
      "pm_avg_speed_kmh",
      "pm_delay_min",
      "vip_congestion_index",
      "vip_delay_min",
      "primary_itp_bypass",
    ];
    const rows = ISLAMABAD_CORRIDORS.map((c) => [
      c.id,
      c.name,
      c.sectors,
      c.lengthKm,
      c.peakWindows,
      c.scenarios.am_rush.congestionIndex,
      c.scenarios.am_rush.avgSpeedKmh,
      c.scenarios.am_rush.delayMinutes,
      c.scenarios.pm_peak.congestionIndex,
      c.scenarios.pm_peak.avgSpeedKmh,
      c.scenarios.pm_peak.delayMinutes,
      c.scenarios.vip_protocol.congestionIndex,
      c.scenarios.vip_protocol.delayMinutes,
      c.itpBypassRoutes[0],
    ]);

    downloadCsvFile(
      "flowtact-islamabad-corridor-benchmarks.csv",
      headers,
      rows
    );
    setExportMessage("Downloaded 6-corridor Islamabad benchmark CSV.");
  };

  const handleExportHourlyMatrix = () => {
    const headers = [
      "hour_pkt",
      ...ISLAMABAD_CORRIDORS.map((c) => c.id),
    ];
    const rows = Array.from({ length: 24 }, (_, hour) => [
      `${String(hour).padStart(2, "0")}:00`,
      ...ISLAMABAD_CORRIDORS.map((c) => c.hourlyProfile[hour] ?? 0),
    ]);

    downloadCsvFile(
      "flowtact-islamabad-24h-demand-matrix.csv",
      headers,
      rows
    );
    setExportMessage("Downloaded 24-hour Islamabad demand matrix CSV.");
  };

  const handleExportCloudDataset = async () => {
    if (!user?.uid) return;
    setExportingCloud(true);
    setExportMessage(null);
    try {
      const [runsSnap, incSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, "forecastRuns"),
            where("ownerId", "==", user.uid),
            limit(50)
          )
        ),
        getDocs(
          query(
            collection(db, "incidents"),
            where("visibility", "==", "public"),
            limit(50)
          )
        ),
      ]);

      const runs = runsSnap.docs.map(
        (d) => ({ id: d.id, ...(d.data() as Omit<ForecastRunDoc, "id">) })
      );
      const alerts = incSnap.docs.map(
        (d) => ({ id: d.id, ...(d.data() as Omit<TrafficIncidentDoc, "id">) })
      );

      const headers = [
        "record_type",
        "record_id",
        "corridor_id",
        "category_or_scenario",
        "status_or_epochs",
        "metric_primary",
        "metric_secondary",
        "notes",
      ];

      const rows: unknown[][] = [
        ...runs.map((r) => [
          "forecast_run",
          r.id,
          r.corridorId,
          r.scenario,
          `${r.epochs} epochs`,
          `RMSE ${r.finalRmse}`,
          `Peak ${r.peakPredictedVolume} vph`,
          `SeqLen ${r.seqLen}h`,
        ]),
        ...alerts.map((a) => [
          "community_alert",
          a.id,
          a.corridorId,
          a.category,
          a.status,
          a.severity,
          `${a.upvotes} upvotes`,
          `${a.title} (${a.locationNote})`,
        ]),
      ];

      downloadCsvFile(
        "flowtact-islamabad-cloud-telemetry-export.csv",
        headers,
        rows
      );
      setExportMessage(
        `Exported ${runs.length} calibration runs and ${alerts.length} community alerts to CSV.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, "forecastRuns");
      } catch {
        setExportMessage(
          "Could not export Cloud Firestore records right now."
        );
      }
    } finally {
      setExportingCloud(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Module 05 · Urban Mobility Research & Civic Reporting
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
            Twin-City Analytics & Transit Insights
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Compare arterial reliability across Islamabad, model Metro & CDA EV
            bus relief impact, and export datasets for civic planning.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Analytics sections"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: "reliability", label: "Corridor Reliability" },
              { id: "transit-relief", label: "Metro & EV Relief Impact" },
              { id: "export", label: "Reports & CSV Export" },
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

      {/* SUB-TAB 1: CORRIDOR RELIABILITY */}
      {subTab === "reliability" && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                  Scenario Congestion Stress Across Islamabad Arterials
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Side-by-side congestion index (0–100) across Morning Surge,
                  Midday, Evening Outbound, and VIP Protocol closures
                </p>
              </div>
              <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>

            <div className="mt-4 h-80 w-full sm:h-96">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={reliabilityChartData}
                  margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                    strokeOpacity={0.25}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    width={36}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "0.5rem",
                      color: "#f8fafc",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="amRush" name="Morning Surge" fill="#f59e0b" />
                  <Bar dataKey="midday" name="Midday Flow" fill="#10b981" />
                  <Bar dataKey="pmPeak" name="Evening Outbound" fill="#ef4444" />
                  <Bar
                    dataKey="vipProtocol"
                    name="VIP Protocol"
                    fill="#8b5cf6"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Corridor</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      AM Speed
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      PM Speed
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      VIP Delay
                    </th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Recommended Time Buffer
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ISLAMABAD_CORRIDORS.map((c) => {
                    const bufferMin = Math.round(
                      (c.scenarios.pm_peak.delayMinutes +
                        c.scenarios.vip_protocol.delayMinutes) /
                        2
                    );
                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-3.5 font-semibold text-slate-950 dark:text-white">
                          {c.name}
                          <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                            {c.lengthKm} km monitored segment
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {c.scenarios.am_rush.avgSpeedKmh} km/h
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {c.scenarios.pm_peak.avgSpeedKmh} km/h
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                          +{c.scenarios.vip_protocol.delayMinutes} min
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400">
                          +{bufferMin} min buffer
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

      {/* SUB-TAB 2: METRO & EV RELIEF IMPACT */}
      {subTab === "transit-relief" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Daily Twin-City Transit Riders</span>
                <Bus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                {transitTotals.baseDailyRiders.toLocaleString()}+
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Metro Red, Orange, Green, Blue & CDA EV buses
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Peak Cars Displaced / Hour</span>
                <TrendingDown className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {(
                  transitTotals.baseCarsDisplaced +
                  transitTotals.projectedExtraCarsRemoved
                ).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Includes +{transitTotals.projectedExtraCarsRemoved} from{" "}
                {evShiftPercent}% modal-shift scenario
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Projected Arterial Delay Cut
              </p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
                −{transitTotals.projectedDelaySavingsMin} min
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Estimated rush-hour savings on Faizabad & Expressway
              </p>
            </div>
          </div>

          {/* Interactive Modal Shift Simulator */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                  CDA Electric Bus & Feeder Expansion Simulator
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Simulate the peak-hour vehicle relief if additional private-car
                  commuters shift onto Metro & CDA EV routes.
                </p>
              </div>
              <span className="font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                +{evShiftPercent}% Rider Growth
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              step={5}
              value={evShiftPercent}
              onChange={(e) => setEvShiftPercent(Number(e.target.value))}
              aria-label="Simulated Metro and CDA EV bus rider growth percentage"
              className="mt-4 w-full accent-emerald-600"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-slate-400">
              <span>0% Baseline</span>
              <span>+15% Current Expansion</span>
              <span>+40% Full Feeder Grid</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {TRANSIT_LINES.map((line) => (
              <div
                key={line.name}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <h4 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                  {line.name}
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {line.corridor}
                </p>
                <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3 font-mono text-xs tabular-nums dark:border-slate-800">
                  <span className="text-slate-700 dark:text-slate-300">
                    {line.dailyRiders.toLocaleString()} riders/day
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    −{line.corridorReliefPct}% peak congestion
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: REPORTS & CSV EXPORT */}
      {subTab === "export" && (
        <div className="space-y-4">
          {exportMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
              {exportMessage}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <FileSpreadsheet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="mt-3 font-display text-sm font-bold text-slate-950 dark:text-white">
                  6-Corridor Operational Benchmark CSV
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Morning, evening, and VIP protocol speed, delay, congestion
                  index, and ITP bypass routes for all six Islamabad arterials.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCorridorBenchmarks}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download Benchmarks CSV
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <FileSpreadsheet className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <h3 className="mt-3 font-display text-sm font-bold text-slate-950 dark:text-white">
                  24-Hour Demand Profile Matrix CSV
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Hour-by-hour (00:00–23:00 PKT) normalized congestion index
                  matrix across Islamabad&apos;s six monitored corridors.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportHourlyMatrix}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download 24h Matrix CSV
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <FileSpreadsheet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="mt-3 font-display text-sm font-bold text-slate-950 dark:text-white">
                  Live Cloud Alerts & Model Runs CSV
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Exports your saved Firestore forecasting calibrations alongside
                  current public Islamabad community road alerts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleExportCloudDataset()}
                disabled={exportingCloud || !user}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                {exportingCloud ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Export Cloud Dataset CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
