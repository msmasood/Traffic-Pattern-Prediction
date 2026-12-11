"use client";

import { useState } from "react";
import { Check, Loader2, Moon, Sun, Save } from "lucide-react";
import { ISLAMABAD_CORRIDORS } from "@/lib/islamabad-corridors";
import {
  BLUEPRINT_LIMITS,
  ISLAMABAD_SECTORS,
  type CorridorId,
  type UserPersona,
  type UserProfileDoc,
  type WorkspaceTheme,
} from "@/lib/firestore-types";
import type { ProfileUpdateInput } from "@/components/providers/FirebaseProvider";

interface ProfileSettingsPanelProps {
  profile: UserProfileDoc;
  theme: WorkspaceTheme;
  onSave: (updates: ProfileUpdateInput) => Promise<void>;
  onThemeChange: (next: WorkspaceTheme) => void;
}

export default function ProfileSettingsPanel({
  profile,
  theme,
  onSave,
  onThemeChange,
}: ProfileSettingsPanelProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [persona, setPersona] = useState<UserPersona>(profile.persona);
  const [homeSector, setHomeSector] = useState(profile.homeSector);
  const [workSector, setWorkSector] = useState(profile.workSector);
  const [preferredCorridor, setPreferredCorridor] = useState<CorridorId>(
    profile.preferredCorridor
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (trimmedName.length < 1 || trimmedName.length > BLUEPRINT_LIMITS.displayNameMax) {
      setValidationError(
        `Display name must be between 1 and ${BLUEPRINT_LIMITS.displayNameMax} characters.`
      );
      return;
    }

    setValidationError(null);
    setSavedNotice(false);
    setSaving(true);
    try {
      await onSave({
        displayName: trimmedName,
        persona,
        homeSector,
        workSector,
        preferredCorridor,
        preferredTheme: theme,
        onboardingCompleted: true,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Commuter &amp; Analyst Profile
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Stored privately in Cloud Firestore under your authenticated UID (
            <span className="font-mono">{profile.email}</span>).
          </p>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          {validationError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {validationError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Display Name
              </span>
              <input
                type="text"
                value={displayName}
                maxLength={BLUEPRINT_LIMITS.displayNameMax}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Workspace Role Focus
              </span>
              <select
                value={persona}
                onChange={(e) => setPersona(e.target.value as UserPersona)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="commuter">Daily Twin-City Commuter</option>
                <option value="analyst">Urban Traffic Analyst</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Home Sector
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
                Work / Campus Sector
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
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Primary Monitored Corridor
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
                  {c.name} ({c.sectors})
                </option>
              ))}
            </select>
          </label>

          <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Command Center Theme
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onThemeChange("dark")}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                  theme === "dark"
                    ? "border-emerald-600 bg-emerald-700 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark Command
              </button>
              <button
                type="button"
                onClick={() => onThemeChange("light")}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                  theme === "light"
                    ? "border-emerald-600 bg-emerald-700 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Civic Daylight
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <Check className="h-4 w-4" />
                Preferences saved to Cloud Firestore
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
