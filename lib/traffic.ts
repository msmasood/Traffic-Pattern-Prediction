import fs from "fs";
import path from "path";
import {
  ISLAMABAD_CORRIDORS,
  type TrafficScenarioId,
} from "@/lib/islamabad-corridors";
import type { CorridorId } from "@/lib/firestore-types";

export interface TrafficRecord {
  datetime: string;
  traffic_count: number;
}

export interface EpochMetric {
  epoch: number;
  mse: number;
  rmse: number;
}

export interface ChartPoint {
  datetime: string;
  actual: number | null;
  predicted: number | null;
  isForecast: boolean;
}

export interface TrainedModelSummary {
  trainedAt: string;
  corridorId: CorridorId;
  scenario: TrafficScenarioId;
  seqLen: number;
  epochs: number;
  batchSize: number;
  trainingSequences: number;
  finalMse: number;
  finalRmse: number;
  peakPredictedVolume: number;
  peakHourLabel: string;
  goldenWindowLabel: string;
  history: EpochMetric[];
  forecastPoints: ChartPoint[];
}

export interface TrafficStateSnapshot {
  corridorId: CorridorId;
  scenario: TrafficScenarioId;
  records: TrafficRecord[];
  tailCount: number;
  chartData: ChartPoint[];
  model: TrainedModelSummary | null;
}

export const VALID_CORRIDOR_IDS: readonly CorridorId[] = [
  "faizabad",
  "zero-point",
  "expressway",
  "srinagar-highway",
  "blue-area-red-zone",
  "ijp-margalla-h8",
];

export const VALID_SCENARIOS: readonly TrafficScenarioId[] = [
  "am_rush",
  "midday",
  "pm_peak",
  "vip_protocol",
];

const CORRIDOR_VOLUME_SCALE: Record<CorridorId, number> = {
  faizabad: 36,
  "zero-point": 34,
  expressway: 40,
  "srinagar-highway": 32,
  "blue-area-red-zone": 24,
  "ijp-margalla-h8": 28,
};

const CSV_PATH = path.join(process.cwd(), "data", "sample_traffic.csv");
const DEFAULT_PERIODS = 500;
const TAIL_WINDOW = 200;
const SEQ_LEN = 24;
const BATCH_SIZE = 32;

const globalStore = globalThis as unknown as {
  __corridorRecords?: Record<string, TrafficRecord[]>;
  __corridorModels?: Record<string, TrainedModelSummary | null>;
};

function getRecordsStore(): Record<string, TrafficRecord[]> {
  if (!globalStore.__corridorRecords) {
    globalStore.__corridorRecords = {};
  }
  return globalStore.__corridorRecords;
}

function getModelsStore(): Record<string, TrainedModelSummary | null> {
  if (!globalStore.__corridorModels) {
    globalStore.__corridorModels = {};
  }
  return globalStore.__corridorModels;
}

export function isValidCorridorId(val: unknown): val is CorridorId {
  return (
    typeof val === "string" &&
    (VALID_CORRIDOR_IDS as readonly string[]).includes(val)
  );
}

export function isValidScenario(val: unknown): val is TrafficScenarioId {
  return (
    typeof val === "string" &&
    (VALID_SCENARIOS as readonly string[]).includes(val)
  );
}

function storeKey(corridorId: CorridorId, scenario: TrafficScenarioId): string {
  return `${corridorId}::${scenario}`;
}

function gaussianRandom(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function formatDateTime(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:00:00`;
}

function parseDateTime(str: string): Date {
  const normalized =
    str.trim().replace(" ", "T") + (str.includes("Z") ? "" : "Z");
  return new Date(normalized);
}

function serializeCsv(records: TrafficRecord[]): string {
  const header = "datetime,traffic_count";
  const rows = records.map((r) => `${r.datetime},${r.traffic_count}`);
  return [header, ...rows].join("\n") + "\n";
}

function scenarioHourlyMultiplier(
  scenario: TrafficScenarioId,
  hour: number
): number {
  switch (scenario) {
    case "am_rush":
      return hour >= 7 && hour <= 10 ? 1.18 : 1.0;
    case "midday":
      return hour >= 12 && hour <= 15 ? 1.12 : 0.94;
    case "pm_peak":
      return hour >= 16 && hour <= 19 ? 1.2 : 1.0;
    case "vip_protocol":
      // Security cordons trigger sharp queue compression around convoy windows
      if (hour === 9 || hour === 10 || hour === 16 || hour === 17) return 1.32;
      return 1.04;
  }
}

/**
 * Generates realistic hourly vehicles/hour telemetry calibrated to the selected
 * Islamabad arterial corridor's 24-hour rush profile and active scenario.
 */
export function generateSampleTraffic(
  periods: number = DEFAULT_PERIODS,
  corridorId: CorridorId = "faizabad",
  scenario: TrafficScenarioId = "am_rush"
): TrafficRecord[] {
  const safePeriods = Math.max(168, Math.min(1000, Math.floor(periods)));
  const corridor =
    ISLAMABAD_CORRIDORS.find((c) => c.id === corridorId) ??
    ISLAMABAD_CORRIDORS[0];
  const scale = CORRIDOR_VOLUME_SCALE[corridorId] ?? 32;

  const now = new Date();
  now.setUTCMinutes(0, 0, 0);
  const start = new Date(now.getTime() - safePeriods * 3600 * 1000);

  const records: TrafficRecord[] = [];
  for (let i = 0; i < safePeriods; i++) {
    const dt = new Date(start.getTime() + i * 3600 * 1000);
    const hour = dt.getUTCHours();
    const dayOfWeek = dt.getUTCDay(); // 0 Sun, 6 Sat
    const weekendFactor = dayOfWeek === 0 ? 0.72 : dayOfWeek === 6 ? 0.84 : 1.0;
    const baseIndex = corridor.hourlyProfile[hour] ?? 50;
    const scenMult = scenarioHourlyMultiplier(scenario, hour);
    const noise = gaussianRandom() * (scale * 1.9);

    const rawCount = Math.max(
      120,
      Math.min(9500, Math.round(baseIndex * scale * weekendFactor * scenMult + noise))
    );

    records.push({
      datetime: formatDateTime(dt),
      traffic_count: rawCount,
    });
  }

  const key = storeKey(corridorId, scenario);
  getRecordsStore()[key] = records;
  getModelsStore()[key] = null;

  if (corridorId === "faizabad" && scenario === "am_rush") {
    try {
      fs.mkdirSync(path.dirname(CSV_PATH), { recursive: true });
      fs.writeFileSync(CSV_PATH, serializeCsv(records), "utf-8");
    } catch {
      // Ephemeral filesystem fallback: in-memory state remains authoritative
    }
  }

  return records;
}

export function getTrafficRecords(
  corridorId: CorridorId = "faizabad",
  scenario: TrafficScenarioId = "am_rush"
): TrafficRecord[] {
  const key = storeKey(corridorId, scenario);
  const cached = getRecordsStore()[key];
  if (cached && cached.length > 0) {
    return cached;
  }
  return generateSampleTraffic(DEFAULT_PERIODS, corridorId, scenario);
}

function formatHourAmPm(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:00 ${suffix} PKT`;
}

/**
 * Builds 24-hour sliding window sequences for the target Islamabad corridor and
 * trains a sequence neural forecasting model using mini-batch Adam & MSE loss.
 */
export function trainTrafficModel(
  epochs: number = 5,
  forecastHours: number = 24,
  corridorId: CorridorId = "faizabad",
  scenario: TrafficScenarioId = "am_rush"
): TrainedModelSummary {
  const safeEpochs = Math.max(1, Math.min(25, Math.floor(epochs)));
  const safeForecastHours = Math.max(6, Math.min(48, Math.floor(forecastHours)));

  const records = getTrafficRecords(corridorId, scenario);
  const series = records.map((r) => r.traffic_count);

  const n = series.length;
  const mean = series.reduce((acc, v) => acc + v, 0) / n;
  const variance =
    series.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / n;
  const std = Math.sqrt(variance) || 1;
  const normalized = series.map((v) => (v - mean) / std);

  const X: number[][] = [];
  const y: number[] = [];
  for (let i = 0; i < n - SEQ_LEN; i++) {
    X.push(normalized.slice(i, i + SEQ_LEN));
    y.push(normalized[i + SEQ_LEN]);
  }

  const numSamples = X.length;
  const hiddenUnits = 16;

  let seed = 42 + corridorId.length * 17 + scenario.length * 7;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  const scale1 = Math.sqrt(2 / (SEQ_LEN + hiddenUnits));
  const scale2 = Math.sqrt(2 / (hiddenUnits + 1));

  const W1 = new Float64Array(hiddenUnits * SEQ_LEN);
  const b1 = new Float64Array(hiddenUnits);
  const W2 = new Float64Array(hiddenUnits);
  let b2 = 0;

  for (let i = 0; i < W1.length; i++) {
    W1[i] = (nextRand() * 2 - 1) * scale1;
  }
  for (let i = 0; i < W2.length; i++) {
    W2[i] = (nextRand() * 2 - 1) * scale2;
  }

  const mW1 = new Float64Array(W1.length);
  const vW1 = new Float64Array(W1.length);
  const mb1 = new Float64Array(b1.length);
  const vb1 = new Float64Array(b1.length);
  const mW2 = new Float64Array(W2.length);
  const vW2 = new Float64Array(W2.length);
  let mb2 = 0;
  let vb2 = 0;

  const lr = 0.03;
  const beta1 = 0.9;
  const beta2 = 0.999;
  const eps = 1e-8;
  let step = 0;

  const predictNormalized = (
    seq: number[]
  ): { out: number; hidden: Float64Array } => {
    const hidden = new Float64Array(hiddenUnits);
    let out = b2;
    for (let h = 0; h < hiddenUnits; h++) {
      let sum = b1[h];
      const offset = h * SEQ_LEN;
      for (let j = 0; j < SEQ_LEN; j++) {
        sum += W1[offset + j] * seq[j];
      }
      const act = Math.tanh(sum);
      hidden[h] = act;
      out += W2[h] * act;
    }
    return { out, hidden };
  };

  const history: EpochMetric[] = [];
  const indices = Array.from({ length: numSamples }, (_, i) => i);

  for (let epoch = 1; epoch <= safeEpochs; epoch++) {
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }

    for (let startIdx = 0; startIdx < numSamples; startIdx += BATCH_SIZE) {
      const endIdx = Math.min(startIdx + BATCH_SIZE, numSamples);
      const batchLen = endIdx - startIdx;

      const gW1 = new Float64Array(W1.length);
      const gb1 = new Float64Array(b1.length);
      const gW2 = new Float64Array(W2.length);
      let gb2 = 0;

      for (let bi = startIdx; bi < endIdx; bi++) {
        const idx = indices[bi];
        const seq = X[idx];
        const target = y[idx];
        const { out, hidden } = predictNormalized(seq);
        const err = (out - target) / batchLen;

        gb2 += err;
        for (let h = 0; h < hiddenUnits; h++) {
          gW2[h] += err * hidden[h];
          const dHidden = err * W2[h] * (1 - hidden[h] * hidden[h]);
          gb1[h] += dHidden;
          const offset = h * SEQ_LEN;
          for (let j = 0; j < SEQ_LEN; j++) {
            gW1[offset + j] += dHidden * seq[j];
          }
        }
      }

      step += 1;
      const b1Corr = 1 - Math.pow(beta1, step);
      const b2Corr = 1 - Math.pow(beta2, step);

      for (let i = 0; i < W1.length; i++) {
        mW1[i] = beta1 * mW1[i] + (1 - beta1) * gW1[i];
        vW1[i] = beta2 * vW1[i] + (1 - beta2) * gW1[i] * gW1[i];
        W1[i] -= (lr * (mW1[i] / b1Corr)) / (Math.sqrt(vW1[i] / b2Corr) + eps);
      }
      for (let i = 0; i < b1.length; i++) {
        mb1[i] = beta1 * mb1[i] + (1 - beta1) * gb1[i];
        vb1[i] = beta2 * vb1[i] + (1 - beta2) * gb1[i] * gb1[i];
        b1[i] -= (lr * (mb1[i] / b1Corr)) / (Math.sqrt(vb1[i] / b2Corr) + eps);
      }
      for (let i = 0; i < W2.length; i++) {
        mW2[i] = beta1 * mW2[i] + (1 - beta1) * gW2[i];
        vW2[i] = beta2 * vW2[i] + (1 - beta2) * gW2[i] * gW2[i];
        W2[i] -= (lr * (mW2[i] / b1Corr)) / (Math.sqrt(vW2[i] / b2Corr) + eps);
      }
      mb2 = beta1 * mb2 + (1 - beta1) * gb2;
      vb2 = beta2 * vb2 + (1 - beta2) * gb2 * gb2;
      b2 -= (lr * (mb2 / b1Corr)) / (Math.sqrt(vb2 / b2Corr) + eps);
    }

    let sqErrSum = 0;
    for (let i = 0; i < numSamples; i++) {
      const { out } = predictNormalized(X[i]);
      const predRaw = out * std + mean;
      const actualRaw = series[i + SEQ_LEN];
      const diff = predRaw - actualRaw;
      sqErrSum += diff * diff;
    }
    const mse = sqErrSum / numSamples;
    history.push({
      epoch,
      mse: Number(Math.min(99999, mse).toFixed(2)),
      rmse: Number(Math.min(999, Math.sqrt(mse)).toFixed(2)),
    });
  }

  const tailStart = Math.max(0, n - TAIL_WINDOW);
  const forecastPoints: ChartPoint[] = [];
  for (let i = tailStart; i < n; i++) {
    let predicted: number | null = null;
    if (i >= SEQ_LEN) {
      const seq = normalized.slice(i - SEQ_LEN, i);
      const { out } = predictNormalized(seq);
      predicted = Number(Math.max(80, out * std + mean).toFixed(1));
    }
    forecastPoints.push({
      datetime: records[i].datetime,
      actual: records[i].traffic_count,
      predicted,
      isForecast: false,
    });
  }

  const rollingWindow = normalized.slice(n - SEQ_LEN);
  const lastDate = parseDateTime(records[n - 1].datetime);

  let peakPredictedVolume = 0;
  let peakHour = 8;
  let lowestDaytimeVolume = Number.POSITIVE_INFINITY;
  let goldenHour = 11;

  for (let h = 1; h <= safeForecastHours; h++) {
    const { out } = predictNormalized(rollingWindow);
    const predRaw = Number(
      Math.max(80, Math.min(9999, out * std + mean)).toFixed(1)
    );
    const nextDate = new Date(lastDate.getTime() + h * 3600 * 1000);
    const utcHour = nextDate.getUTCHours();

    if (predRaw > peakPredictedVolume) {
      peakPredictedVolume = predRaw;
      peakHour = utcHour;
    }
    if (utcHour >= 6 && utcHour <= 20 && predRaw < lowestDaytimeVolume) {
      lowestDaytimeVolume = predRaw;
      goldenHour = utcHour;
    }

    forecastPoints.push({
      datetime: formatDateTime(nextDate),
      actual: null,
      predicted: predRaw,
      isForecast: true,
    });
    rollingWindow.shift();
    rollingWindow.push(out);
  }

  const lastMetric = history[history.length - 1];
  const summary: TrainedModelSummary = {
    trainedAt: new Date().toISOString(),
    corridorId,
    scenario,
    seqLen: SEQ_LEN,
    epochs: safeEpochs,
    batchSize: BATCH_SIZE,
    trainingSequences: numSamples,
    finalMse: lastMetric.mse,
    finalRmse: lastMetric.rmse,
    peakPredictedVolume: Math.round(peakPredictedVolume),
    peakHourLabel: formatHourAmPm(peakHour),
    goldenWindowLabel: `${formatHourAmPm(goldenHour)} – ${formatHourAmPm(goldenHour + 1)}`,
    history,
    forecastPoints,
  };

  getModelsStore()[storeKey(corridorId, scenario)] = summary;
  return summary;
}

export function getTrafficStateSnapshot(
  corridorId: CorridorId = "faizabad",
  scenario: TrafficScenarioId = "am_rush"
): TrafficStateSnapshot {
  const records = getTrafficRecords(corridorId, scenario);
  const model = getModelsStore()[storeKey(corridorId, scenario)] ?? null;

  const tailRecords = records.slice(-TAIL_WINDOW);
  const chartData: ChartPoint[] = model
    ? model.forecastPoints
    : tailRecords.map((r) => ({
        datetime: r.datetime,
        actual: r.traffic_count,
        predicted: null,
        isForecast: false,
      }));

  return {
    corridorId,
    scenario,
    records,
    tailCount: tailRecords.length,
    chartData,
    model,
  };
}
