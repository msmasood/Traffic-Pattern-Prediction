"use client";

import { useState } from "react";
import { Compass, Loader2, Navigation, BarChart3 } from "lucide-react";
import { ISLAMABAD_CORRIDORS } from "@/lib/islamabad-corridors";
import {
  ISLAMABAD_SECTORS,
  type CorridorId,
  type UserPersona,
  type UserProfileDoc,
} from "@/lib/firestore-types";
import type { ProfileUpdateInput } from "@/components/providers/FirebaseProvider";

interface OnboardingCardProps {
  profile: UserProfileDoc;
  onSave: (updates: ProfileUpdateInput) => Promise<void>;
}

export default function OnboardingCard({
  profile,
  onSave,
}: OnboardingCardProps) {
  const [persona, setPersona] = useState<UserPersona>(profile.persona);
  const [homeSector, setHomeSector] = useState<string>(profile.homeSector);
  const [workSector, setWorkSector] = useState<string>(profile.workSector);
  const [preferredCorridor, setPreferredCorridor] = useState<CorridorId>(
    profile.preferredCorridor
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        persona,
        homeSector,
        workSector,
        preferredCorridor,
        onboardingCompleted: true,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mb-6 rounded-2xl border border-emerald-200 bg-white p-6 dark:border-emerald-900/60 dark:bg-slate-900">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Initial Workspace Calibration · Synced to Firestore
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
            Personalize your Islamabad traffic profile
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onSave({ onboardingCompleted: true })}
          className="self-start text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white sm:self-center"
        >
          Skip for now
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setPersona("commuter")}
            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
              persona === "commuter"
                ? "border-emerald-600 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/40"
                : "border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:bg-slate-800/70"
            }`}
          >
            <Navigation className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-slate-950 dark:text-white">
                Twin-City Commuter
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Prioritize live detours, saved Islamabad–Rawalpindi commutes,
                and VIP closure alerts.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPersona("analyst")}
            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
              persona === "analyst"
                ? "border-emerald-600 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/40"
                : "border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:bg-slate-800/70"
            }`}
          >
            <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-slate-950 dark:text-white">
                Urban Traffic Analyst
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Prioritize 24-hour sequence model calibration, corridor delay
                benchmarks, and exports.
              </p>
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Home Sector / Area
            </span>
            <select
              value={homeSector}
              onChange={(e) => setHomeSector(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {ISLAMABAD_SECTORS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Work / Campus Destination
            </span>
            <select
              value={workSector}
              onChange={(e) => setWorkSector(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {ISLAMABAD_SECTORS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Primary Watched Corridor
            </span>
            <select
              value={preferredCorridor}
              onChange={(e) =>
                setPreferredCorridor(e.target.value as CorridorId)
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {ISLAMABAD_CORRIDORS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Compass className="h-4 w-4" />
            )}
            Save Commute Profile
          </button>
        </div>
      </form>
    </div>
  );
}
