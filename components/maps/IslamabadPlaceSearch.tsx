"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { Loader2, MapPin, RefreshCw, Search, X } from "lucide-react";
import {
  reportIfQuotaExceeded,
  useGoogleMapsStatus,
} from "@/components/maps/GoogleMapsShell";
import {
  searchIslamabadDemoPlaces,
  type DemoPlaceEntry,
} from "@/lib/islamabad-demo-routing";

export interface SelectedPlacePoint {
  label: string;
  formattedAddress: string;
  lat: number;
  lng: number;
  placeId?: string;
}

// Islamabad & Rawalpindi Twin-City Bounding Bias
const ISLAMABAD_LOCATION_BIAS = {
  north: 33.86,
  south: 33.48,
  east: 73.32,
  west: 72.78,
} as const;

interface IslamabadPlaceSearchProps {
  id: string;
  label: string;
  placeholder: string;
  value: SelectedPlacePoint | null;
  onSelect: (place: SelectedPlacePoint | null) => void;
}

export default function IslamabadPlaceSearch({
  id,
  label,
  placeholder,
  value,
  onSelect,
}: IslamabadPlaceSearchProps) {
  const { hasApiKey } = useGoogleMapsStatus();
  const placesLib = useMapsLibrary("places");

  const [queryText, setQueryText] = useState(value?.label ?? "");
  const [isEditing, setIsEditing] = useState(false);
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [demoSuggestions, setDemoSuggestions] = useState<DemoPlaceEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Keep visible input synchronized when parent loads a saved commute or preset
  const externalLabel = value?.label ?? "";
  useEffect(() => {
    if (!isEditing) {
      setQueryText(externalLabel);
    }
  }, [externalLabel, isEditing]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsEditing(false);
        setSuggestions([]);
        setDemoSuggestions([]);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const trimmed = queryText.trim();

  // Instant curated Islamabad & Rawalpindi directory search when in Demo Mode (!hasApiKey)
  useEffect(() => {
    if (hasApiKey || !isEditing) {
      setDemoSuggestions([]);
      return;
    }
    setDemoSuggestions(searchIslamabadDemoPlaces(trimmed));
  }, [hasApiKey, isEditing, trimmed]);

  // Debounced Places API (New) AutocompleteSuggestion fetch with session tokens
  useEffect(() => {
    if (!hasApiKey || !placesLib || !isEditing) return;

    if (trimmed.length < 2) {
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      const request: google.maps.places.AutocompleteRequest = {
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ["pk"],
        language: "en",
        region: "pk",
        locationBias: ISLAMABAD_LOCATION_BIAS,
      };

      setLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res?.suggestions ?? []);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setLoading(false);
          const isQuota = reportIfQuotaExceeded(err);
          setError(
            isQuota
              ? "Places API quota limit reached."
              : "Could not load Islamabad place suggestions."
          );
          console.error("AutocompleteSuggestion request failed:", err);
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setLoading(false);
      }
    };
  }, [hasApiKey, placesLib, isEditing, trimmed, retryCount]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setSuggestions([]);
    setDemoSuggestions([]);
    setError(null);
    setLoading(false);
  }, []);

  const handleSelectDemoPlace = useCallback(
    (place: DemoPlaceEntry) => {
      onSelect({
        label: place.label,
        formattedAddress: place.formattedAddress,
        lat: place.lat,
        lng: place.lng,
        placeId: `demo:${place.id}`,
      });
      setQueryText(place.label);
      setIsEditing(false);
      resetSession();
    },
    [onSelect, resetSession]
  );

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;

      const prediction = suggestion.placePrediction;
      const place = prediction.toPlace();
      setSelecting(true);
      setError(null);

      try {
        await place.fetchFields({
          fields: ["displayName", "formattedAddress", "location"],
        });

        const loc = place.location;
        if (!loc) {
          setError("Selected place does not include coordinates.");
          setSelecting(false);
          return;
        }

        const lat = typeof loc.lat === "function" ? loc.lat() : Number(loc.lat);
        const lng = typeof loc.lng === "function" ? loc.lng() : Number(loc.lng);
        const displayLabel =
          place.displayName || prediction.mainText?.text || prediction.text.text;
        const formattedAddress =
          place.formattedAddress || prediction.text.text || displayLabel;

        onSelect({
          label: displayLabel,
          formattedAddress,
          lat,
          lng,
          placeId: prediction.placeId,
        });

        setQueryText(displayLabel);
        setIsEditing(false);
        resetSession();
      } catch (err: unknown) {
        const isQuota = reportIfQuotaExceeded(err);
        setError(
          isQuota
            ? "Places API quota limit reached while loading coordinates."
            : "Unable to load details for that place."
        );
        console.error("Place.fetchFields failed:", err);
      } finally {
        setSelecting(false);
      }
    },
    [placesLib, onSelect, resetSession]
  );

  const handleRetry = () => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  };

  const handleClear = () => {
    setQueryText("");
    setIsEditing(false);
    resetSession();
    onSelect(null);
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
      >
        {label}
      </label>
      <div className="relative mt-1.5">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          type="text"
          value={queryText}
          onFocus={() => setIsEditing(true)}
          onChange={(e) => {
            setQueryText(e.target.value);
            setIsEditing(true);
            setError(null);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
        {(loading || selecting) && (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-emerald-600 dark:text-emerald-400" />
        )}
        {!loading && !selecting && queryText && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={`Clear ${label}`}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {value && !isEditing && (
        <p className="mt-1 truncate font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
          {value.formattedAddress} · {value.lat.toFixed(4)},{" "}
          {value.lng.toFixed(4)}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex shrink-0 items-center gap-1 font-semibold underline"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}

      {isEditing && !hasApiKey && demoSuggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {demoSuggestions.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => handleSelectDemoPlace(place)}
                className="flex w-full items-start gap-2.5 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-slate-900 dark:text-slate-100">
                    {place.label}
                  </span>
                  <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {place.formattedAddress} · {place.category}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {isEditing && hasApiKey && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onClick={() => void handleSelectSuggestion(suggestion)}
                  className="flex w-full items-start gap-2.5 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-slate-900 dark:text-slate-100">
                      {pred.mainText?.text || pred.text.text}
                    </span>
                    {pred.secondaryText?.text && (
                      <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {pred.secondaryText.text}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
