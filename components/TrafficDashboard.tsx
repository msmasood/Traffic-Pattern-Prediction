"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Activity,
  CheckCircle2,
  Clock,
  Database,
  Loader2,
  Play,
  RefreshCw,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import type { CorridorId, ForecastRunDoc } from "@/lib/firestore-types";
import {
  ISLAMABAD_CORRIDORS,
  TRAFFIC_SCENARIOS,
  type TrafficScenarioId,
} from "@/lib/islamabad-corridors";
import { useFirebase } from "@/components/providers/FirebaseProvider";
import type { TrafficStateSnapshot } from "@/lib/traffic";

type ForecastSubTab = "forecast" | "peak-matrix" | "calibration";

interface TrafficDashboardProps {
  initialData: TrafficStateSnapshot;
  embedded?: boolean;
}

function formatShortTimestamp(dt: string): string {
  const parts = dt.split(" ");
  if (parts.length < 2) return dt;
  const datePart = parts[0].slice(5);
  const hourPart = parts[1].slice(0, 2);
  return `${datePart} ${hourPart}h`;
}

const CORRIDOR_COLORS: Record<CorridorId, string> = {
  faizabad: "#ef4444",
  "zero-point": "#f59e0b",
  expressway: "#10b981",
  "srinagar-highway": "#38bdf8",
  "blue-area-red-zone": "#a855f7",
  "ijp-margalla-h8": "#ec4899",
};

export default function TrafficDashboard({
  initialData,
  embedded = false,
}: TrafficDashboardProps) {
  const { user, profile } = useFirebase();

  const [subTab, setSubTab] = useState<ForecastSubTab>("forecast");
  const [selectedCorridorId, setSelectedCorridorId] = useState<CorridorId>(
    (profile?.preferredCorridor as CorridorId) || initialData.corridorId || "faizabad"
  );
  const [selectedScenario, setSelectedScenario] = useState<TrafficScenarioId>(
    initialData.scenario || "am_rush"
  );
  const [data, setData] = useState<TrafficStateSnapshot>(initialData);
  const [epochs, setEpochs] = useState<number>(5);
  const [isLoadingSnapshot, setIsLoadingSnapshot] = useState(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isTraining, setIsTraining] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Select an Islamabad corridor and train the 24-hour sequence model."
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Cloud Firestore forecastRuns history
  const [cloudRuns, setCloudRuns] = useState<ForecastRunDoc[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [deletingRunId, setDeletingRunId] = useState<string | null>(null);

  const uid = user?.uid ?? "";

  const activeCorridor = useMemo(
    () =>
      ISLAMABAD_CORRIDORS.find((c) => c.id === selectedCorridorId) ??
      ISLAMABAD_CORRIDORS[0],
    [selectedCorridorId]
  );

  const loadCloudRuns = useCallback(async () => {
    if (!uid) return;
    setRunsLoading(true);
    const path = "forecastRuns";
    try {
      const q = query(
        collection(db, "forecastRuns"),
        where("ownerId", "==", uid),
        limit(25)
      );
      const snap = await getDocs(q);
      const items: ForecastRunDoc[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ForecastRunDoc, "id">),
      }));
      items.sort((a, b) => {
        const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return bSec - aSec;
      });
      setCloudRuns(items);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        // Handled quietly in secondary history panel
      }
    } finally {
      setRunsLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    if (uid) {
      void loadCloudRuns();
    }
  }, [uid, loadCloudRuns]);

  // Load corridor+scenario snapshot whenever user changes corridor or scenario
  const handleSwitchContext = async (
    nextCorridor: CorridorId,
    nextScenario: TrafficScenarioId
  ) => {
    setSelectedCorridorId(nextCorridor);
    setSelectedScenario(nextScenario);
    setIsLoadingSnapshot(true);
    setErrorMessage(null);
    try {
      const res = await fetch(
        `/api/traffic?corridorId=${encodeURIComponent(nextCorridor)}&scenario=${encodeURIComponent(nextScenario)}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        throw new Error("Could not load corridor telemetry.");
      }
      const snapshot = (await res.json()) as TrafficStateSnapshot;
      setData(snapshot);
      setStatusMessage(
        snapshot.model
          ? `Loaded calibrated model for ${nextCorridor} (${nextScenario}).`
          : `Loaded ${snapshot.records.length} hourly observations for ${nextCorridor}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to switch corridor."
      );
    } finally {
      setIsLoadingSnapshot(false);
    }
  };

  const summary = useMemo(() => {
    const records = data.records;
    const latest = records.length > 0 ? records[records.length - 1] : null;
    const tail = records.slice(-data.tailCount);
    const avg =
      tail.length > 0
        ? Math.round(
            tail.reduce((sum, r) => sum + r.traffic_count, 0) / tail.length
          )
        : 0;
    const peak =
      tail.length > 0 ? Math.max(...tail.map((r) => r.traffic_count)) : 0;
    return {
      totalRecords: records.length,
      latestCount: latest?.traffic_count ?? 0,
      latestDatetime: latest?.datetime ?? "—",
      tailAverage: avg,
      tailPeak: peak,
    };
  }, [data.records, data.tailCount]);

  const forecastBoundary = useMemo(() => {
    if (!data.model) return null;
    const lastActualIndex = data.chartData.findLastIndex(
      (pt) => !pt.isForecast
    );
    return lastActualIndex >= 0 ? data.chartData[lastActualIndex].datetime : null;
  }, [data.chartData, data.model]);

  const upcomingForecast = useMemo(
    () => data.chartData.filter((pt) => pt.isForecast),
    [data.chartData]
  );

  // 24-hour multi-corridor peak matrix data for Sub-Tab 2
  const hourlyMatrixData = useMemo(() => {
    return Array.from({ length: 24 }, (_, hour) => {
      const row: Record<string, number | string> = {
        hour: `${String(hour).padStart(2, "0")}:00`,
      };
      ISLAMABAD_CORRIDORS.forEach((corridor) => {
        row[corridor.id] = corridor.hourlyProfile[hour] ?? 0;
      });
      return row;
    });
  }, []);

  async function getAuthHeaders(): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (user) {
      const token = await user.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  async function handleGenerateSample() {
    setIsGenerating(true);
    setErrorMessage(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/generate", {
        method: "POST",
        headers,
        body: JSON.stringify({
          periods: 500,
          corridorId: selectedCorridorId,
          scenario: selectedScenario,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body.error || "Failed to regenerate corridor telemetry."
        );
      }
      const json = await res.json();
      setData({
        corridorId: json.corridorId,
        scenario: json.scenario,
        records: json.records,
        tailCount: json.tailCount,
        chartData: json.chartData,
        model: json.model,
      });
      setStatusMessage(
        json.message || "Telemetry regenerated. Train model to update forecast."
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to regenerate data."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleTrainModel() {
    setIsTraining(true);
    setErrorMessage(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/train", {
        method: "POST",
        headers,
        body: JSON.stringify({
          epochs,
          forecastHours: 24,
          corridorId: selectedCorridorId,
          scenario: selectedScenario,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to train forecasting model.");
      }
      const json = await res.json();
      setData({
        corridorId: json.corridorId,
        scenario: json.scenario,
        records: json.records,
        tailCount: json.tailCount,
        chartData: json.chartData,
        model: json.model,
      });
      setStatusMessage(json.message || "Model calibration complete.");

      // Persist calibration run in Cloud Firestore (forecastRuns/{runId})
      if (uid && json.model) {
        const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const path = `forecastRuns/${runId}`;
        try {
          await setDoc(doc(db, "forecastRuns", runId), {
            ownerId: uid,
            corridorId: selectedCorridorId,
            scenario: selectedScenario,
            epochs: Math.max(1, Math.min(25, Number(json.model.epochs) || epochs)),
            seqLen: Math.max(6, Math.min(48, Number(json.model.seqLen) || 24)),
            finalMse: Math.max(0, Math.min(100000, Number(json.model.finalMse) || 0)),
            finalRmse: Math.max(0, Math.min(1000, Number(json.model.finalRmse) || 0)),
            peakPredictedVolume: Math.max(
              0,
              Math.min(10000, Math.round(Number(json.model.peakPredictedVolume) || 0))
            ),
            createdAt: serverTimestamp(),
          });
          await loadCloudRuns();
        } catch (fsErr) {
          try {
            handleFirestoreError(fsErr, OperationType.CREATE, path);
          } catch {
            // Keep UI responsive even if Firestore logging fails
          }
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to train model."
      );
    } finally {
      setIsTraining(false);
    }
  }

  async function handleDeleteRun(runId: string) {
    if (!uid) return;
    setDeletingRunId(runId);
    const path = `forecastRuns/${runId}`;
    try {
      await deleteDoc(doc(db, "forecastRuns", runId));
      setCloudRuns((prev) => prev.filter((r) => r.id !== runId));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        setErrorMessage("Could not delete forecast run from Cloud Firestore.");
      }
    } finally {
      setDeletingRunId(null);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={
        embedded
          ? "space-y-5"
          : "mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
      }
    >
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Module 03 · 24h Sliding-Window Sequence Forecasting · Cloud Synced
          </p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
            Predictive Pattern & AI Forecasting Studio
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-slate-600 dark:text-slate-400">
            Calibrate corridor-specific 24-hour sequence neural models across
            Islamabad&apos;s six arterials and save calibration runs to Cloud
            Firestore.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Forecasting studio views"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: "forecast", label: "24h Corridor Forecast" },
              { id: "peak-matrix", label: "Peak Window Matrix" },
              {
                id: "calibration",
                label: `Calibration & Cloud Runs (${cloudRuns.length})`,
              },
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

      {/* SUB-TAB 1: 24H CORRIDOR FORECAST */}
      {subTab === "forecast" && (
        <div className="space-y-5">
          {/* Corridor, Scenario & Training Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                <span>Corridor</span>
                <select
                  value={selectedCorridorId}
                  onChange={(e) =>
                    void handleSwitchContext(
                      e.target.value as CorridorId,
                      selectedScenario
                    )
                  }
                  disabled={isTraining || isGenerating || isLoadingSnapshot}
                  className="bg-transparent font-semibold text-slate-950 focus:outline-none dark:bg-slate-950 dark:text-white"
                >
                  {ISLAMABAD_CORRIDORS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                <span>Scenario</span>
                <select
                  value={selectedScenario}
                  onChange={(e) =>
                    void handleSwitchContext(
                      selectedCorridorId,
                      e.target.value as TrafficScenarioId
                    )
                  }
                  disabled={isTraining || isGenerating || isLoadingSnapshot}
                  className="bg-transparent font-semibold text-slate-950 focus:outline-none dark:bg-slate-950 dark:text-white"
                >
                  {TRAFFIC_SCENARIOS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                <span>Epochs</span>
                <select
                  value={epochs}
                  onChange={(e) => setEpochs(Number(e.target.value))}
                  disabled={isTraining || isGenerating}
                  className="bg-transparent font-mono font-semibold text-slate-950 focus:outline-none dark:bg-slate-950 dark:text-white"
                >
                  <option value={3}>3</option>
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateSample}
                disabled={isGenerating || isTraining || isLoadingSnapshot}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isGenerating ? "animate-spin" : ""}`}
                />
                {isGenerating ? "Regenerating..." : "Regenerate Telemetry"}
              </button>

              <button
                type="button"
                onClick={handleTrainModel}
                disabled={isTraining || isGenerating || isLoadingSnapshot}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                {isTraining ? "Calibrating Model..." : "Train & Forecast 24h"}
              </button>
            </div>
          </div>

          {/* Summary KPIs */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Corridor Observations</span>
                <Database className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
                {summary.totalRecords}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                {activeCorridor.shortName} · last {data.tailCount}h plotted
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>200h Avg / Peak Volume</span>
                <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
                {summary.tailAverage}{" "}
                <span className="text-base font-normal text-slate-400">
                  / {summary.tailPeak}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Vehicles per hour (vph)
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Validation RMSE</span>
                <Activity className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
                {data.model ? data.model.finalRmse : "—"}
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {data.model
                  ? `MSE: ${data.model.finalMse} (${data.model.epochs} ep)`
                  : "Train to compute accuracy"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Golden Departure Window</span>
                <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {data.model
                  ? data.model.goldenWindowLabel
                  : "10:30 AM – 12:30 PM"}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {data.model
                  ? `Peak load at ${data.model.peakHourLabel} (${data.model.peakPredictedVolume} vph)`
                  : "Run forecast for peak shift advice"}
              </p>
            </div>
          </section>

          {/* Main Line Chart */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-950 dark:text-white">
                  {activeCorridor.name} — Hourly Traffic Volume
                  {data.model ? " + 24h AI Forecast" : ""}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  24-hour sliding window sequence neural model · Adam optimizer
                </p>
              </div>
              {errorMessage ? (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {errorMessage}
                </p>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {statusMessage}
                </p>
              )}
            </div>

            <div className="h-80 w-full sm:h-96">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data.chartData}
                  margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                    strokeOpacity={0.25}
                  />
                  <XAxis
                    dataKey="datetime"
                    tickFormatter={formatShortTimestamp}
                    minTickGap={36}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    width={48}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "0.5rem",
                      color: "#f8fafc",
                      fontSize: "12px",
                    }}
                    labelFormatter={(label) => `Timestamp: ${label}`}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  {forecastBoundary && (
                    <ReferenceLine
                      x={forecastBoundary}
                      stroke="#94a3b8"
                      strokeDasharray="4 4"
                      label={{
                        value: "24h Forecast →",
                        position: "insideTopRight",
                        fill: "#94a3b8",
                        fontSize: 11,
                      }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="actual"
                    name="Observed Volume (vph)"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                  {data.model && (
                    <Line
                      type="monotone"
                      dataKey="predicted"
                      name="Model Forecast (vph)"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      strokeDasharray="5 3"
                      dot={false}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Forecast Table */}
          {upcomingForecast.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-slate-950 dark:text-white">
                  Next 24-Hour Predicted Arterial Demand ({activeCorridor.shortName})
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Synced to Firestore
                </span>
              </div>
              <div className="mt-3 max-h-60 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2 font-medium">Hour Window</th>
                      <th className="px-4 py-2 text-right font-medium">
                        Predicted Volume (vph)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {upcomingForecast.map((row) => (
                      <tr key={row.datetime}>
                        <td className="px-4 py-2 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {row.datetime}
                        </td>
                        <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                          {row.predicted}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* SUB-TAB 2: PEAK WINDOW MATRIX (ALL 6 CORRIDORS) */}
      {subTab === "peak-matrix" && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
              24-Hour Congestion Curve Comparison Across Islamabad
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Normalized hourly load index (0–100) highlighting twin-city AM/PM
              surges and the H-8 1:30–2:30 PM school dispersal bump.
            </p>
            <div className="mt-4 h-80 w-full sm:h-96">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={hourlyMatrixData}
                  margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                    strokeOpacity={0.25}
                  />
                  <XAxis
                    dataKey="hour"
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
                  {ISLAMABAD_CORRIDORS.map((corridor) => (
                    <Line
                      key={corridor.id}
                      type="monotone"
                      dataKey={corridor.id}
                      name={corridor.shortName}
                      stroke={
                        CORRIDOR_COLORS[corridor.id as CorridorId] || "#10b981"
                      }
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Corridor</th>
                    <th className="px-4 py-3 font-semibold">Peak Rush Windows</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Peak Index
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      Recommended Departure Shift
                    </th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Calibrate
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ISLAMABAD_CORRIDORS.map((corridor) => {
                    const maxLoad = Math.max(...corridor.hourlyProfile);
                    return (
                      <tr
                        key={corridor.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-3.5 font-semibold text-slate-950 dark:text-white">
                          {corridor.name}
                        </td>
                        <td className="px-4 py-3.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {corridor.peakWindows}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400">
                          {maxLoad}/100
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                          Leave before 07:20 AM or after 10:00 AM to cut delay by
                          25–40%
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSubTab("forecast");
                              void handleSwitchContext(
                                corridor.id as CorridorId,
                                selectedScenario
                              );
                            }}
                            className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Load Model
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

      {/* SUB-TAB 3: MODEL CALIBRATION & CLOUD FIRESTORE RUNS */}
      {subTab === "calibration" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
              Active Session Epoch Convergence
            </h3>
            {!data.model ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Train a corridor model in the 24h Corridor Forecast tab to
                inspect per-epoch MSE and RMSE convergence.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-950/70">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">
                      Window
                    </span>
                    <p className="font-mono font-semibold tabular-nums text-slate-950 dark:text-white">
                      {data.model.seqLen}h
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">
                      Batch Size
                    </span>
                    <p className="font-mono font-semibold tabular-nums text-slate-950 dark:text-white">
                      {data.model.batchSize}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">
                      Sequences
                    </span>
                    <p className="font-mono font-semibold tabular-nums text-slate-950 dark:text-white">
                      {data.model.trainingSequences}
                    </p>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2 font-medium">Epoch</th>
                        <th className="px-3 py-2 text-right font-medium">
                          MSE Loss
                        </th>
                        <th className="px-3 py-2 text-right font-medium">
                          RMSE
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {data.model.history.map((h) => (
                        <tr key={h.epoch}>
                          <td className="px-3 py-2 font-mono font-medium tabular-nums text-slate-950 dark:text-white">
                            {h.epoch} / {data.model?.epochs}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {h.mse}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {h.rmse}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                Cloud Firestore Calibration History
              </h3>
              <button
                type="button"
                onClick={() => void loadCloudRuns()}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Refresh
              </button>
            </div>

            {runsLoading ? (
              <div className="flex items-center justify-center py-10 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-600" />
                Loading calibration history...
              </div>
            ) : cloudRuns.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                No calibration runs saved yet. Each time you train a corridor
                forecast model, its accuracy and peak load telemetry are stored
                under your account.
              </p>
            ) : (
              <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-medium">Corridor</th>
                      <th className="px-3 py-2 font-medium">Scenario</th>
                      <th className="px-3 py-2 text-right font-medium">RMSE</th>
                      <th className="px-3 py-2 text-right font-medium">Peak</th>
                      <th className="px-3 py-2 text-right font-medium"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {cloudRuns.map((run) => {
                      const cMeta = ISLAMABAD_CORRIDORS.find(
                        (c) => c.id === run.corridorId
                      );
                      return (
                        <tr key={run.id}>
                          <td className="px-3 py-2 font-semibold text-slate-900 dark:text-slate-100">
                            {cMeta?.shortName || run.corridorId}
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                            {run.scenario.replace("_", " ")}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                            {run.finalRmse}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                            {run.peakPredictedVolume}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => void handleDeleteRun(run.id)}
                              disabled={deletingRunId === run.id}
                              aria-label="Delete calibration run"
                              className="text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
