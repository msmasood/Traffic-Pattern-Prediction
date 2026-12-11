"use client";

import { useEffect, useMemo, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MapPin,
  PlusCircle,
  Radio,
  ShieldAlert,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import {
  BLUEPRINT_LIMITS,
  sanitizeText,
  type CorridorId,
  type IncidentCategory,
  type IncidentSeverity,
  type TrafficIncidentDoc,
} from "@/lib/firestore-types";
import { ISLAMABAD_CORRIDORS } from "@/lib/islamabad-corridors";
import { useFirebase } from "@/components/providers/FirebaseProvider";

type CommunitySubTab = "feed" | "report" | "advisories";

const INCIDENT_CATEGORIES: Array<{
  id: IncidentCategory;
  label: string;
}> = [
  { id: "vip_protocol", label: "VIP Convoy / Protocol Closure" },
  { id: "protest_blockade", label: "Sit-In / Road Blockade" },
  { id: "construction", label: "CDA Roadworks / Underpass" },
  { id: "accident", label: "Collision / Vehicle Breakdown" },
  { id: "school_rush", label: "School / University Dispersal" },
  { id: "weather_hazard", label: "Rain / Waterlogging / Fog" },
];

const SEVERITY_OPTIONS: Array<{
  id: IncidentSeverity;
  label: string;
  tone: string;
}> = [
  {
    id: "moderate",
    label: "Moderate",
    tone: "text-amber-700 dark:text-amber-300",
  },
  { id: "heavy", label: "Heavy", tone: "text-amber-600 dark:text-amber-400" },
  { id: "severe", label: "Severe", tone: "text-red-600 dark:text-red-400" },
];

const ITP_ADVISORIES = [
  {
    id: "itp-heavy-vehicles",
    title: "Heavy Vehicle Entry Restriction (Islamabad ICT)",
    window: "07:00 AM – 10:00 PM Daily",
    corridors: "Islamabad Expressway · Srinagar Hwy · IJP Road",
    guidance:
      "Heavy commercial trucks and dumpers are restricted from entering central Islamabad corridors during peak daytime hours; staging areas operate near Rawat, T-Chowk, and Sangjani.",
  },
  {
    id: "itp-red-zone",
    title: "Red Zone Gate Protocol & Diplomatic Convoys",
    window: "Dynamic Rolling Advisories",
    corridors: "Constitution Ave · Serena Chowk · Express Chowk",
    guidance:
      "When Express Chowk and NADRA Chowk are closed for protocol or gatherings, authorized pass holders enter via Ayub Chowk (Marriott) while public commuters divert onto Margalla Road.",
  },
  {
    id: "itp-school-hub",
    title: "H-8 & F-8 Educational Cluster Dispersal Plan",
    window: "07:30–08:45 AM · 01:30–02:45 PM (Mon–Fri)",
    corridors: "H-8 Underpass · 9th Ave · Service Road East",
    guidance:
      "Double parking outside H-8/H-9 and F-8 institutions triggers queue spillover onto Faisal Avenue and Srinagar Highway. Use 9th Avenue elevated corridor to bypass school-zone friction.",
  },
  {
    id: "itp-fm924",
    title: "ITP Live Radio & Emergency Helpline",
    window: "24/7 Operations",
    corridors: "All Islamabad & Twin-City Connectors",
    guidance:
      "Tune to ITP FM 92.4 for real-time diversion orders or contact Islamabad Traffic Police Helpline 1915 for highway breakdown clearance and tow support.",
  },
];

function formatRelativeTime(createdAt: unknown): string {
  const seconds = (createdAt as { seconds?: number } | undefined)?.seconds;
  if (!seconds) return "Just now";
  const diffMin = Math.max(0, Math.floor((Date.now() / 1000 - seconds) / 60));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

interface CommunityAlertsModuleProps {
  onInspectCorridorOnMap?: (corridorId: string) => void;
}

export default function CommunityAlertsModule({
  onInspectCorridorOnMap,
}: CommunityAlertsModuleProps) {
  const { user, profile } = useFirebase();

  const [subTab, setSubTab] = useState<CommunitySubTab>("feed");
  const [incidents, setIncidents] = useState<TrafficIncidentDoc[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  const [corridorFilter, setCorridorFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "cleared">(
    "all"
  );

  // Track incidents the signed-in user has already upvoted
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Submit Report form state
  const [corridorId, setCorridorId] = useState<CorridorId>(
    (profile?.preferredCorridor as CorridorId) || "faizabad"
  );
  const [category, setCategory] = useState<IncidentCategory>("vip_protocol");
  const [severity, setSeverity] = useState<IncidentSeverity>("heavy");
  const [title, setTitle] = useState("");
  const [locationNote, setLocationNote] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const uid = user?.uid ?? "";
  const isAdminEmail = user?.email === "smasoodpk@gmail.com";

  // Live bounded Firestore listener on public Islamabad incidents
  useEffect(() => {
    if (!uid) return;
    setLoadingFeed(true);
    setFeedError(null);

    const q = query(
      collection(db, "incidents"),
      where("visibility", "==", "public"),
      limit(30)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: TrafficIncidentDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TrafficIncidentDoc, "id">),
        }));
        // Sort newest first client-side (avoids composite index dependency)
        list.sort((a, b) => {
          const aSec =
            (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bSec =
            (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bSec - aSec;
        });
        setIncidents(list);
        setLoadingFeed(false);
      },
      (err) => {
        setLoadingFeed(false);
        try {
          handleFirestoreError(err, OperationType.LIST, "incidents");
        } catch {
          setFeedError(
            "Unable to stream live community alerts from Firestore."
          );
        }
      }
    );

    return () => unsubscribe();
  }, [uid]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((item) => {
      if (corridorFilter !== "all" && item.corridorId !== corridorFilter) {
        return false;
      }
      if (statusFilter === "active" && item.status === "cleared") return false;
      if (statusFilter === "cleared" && item.status !== "cleared") return false;
      return true;
    });
  }, [incidents, corridorFilter, statusFilter]);

  const activeCount = useMemo(
    () => incidents.filter((i) => i.status !== "cleared").length,
    [incidents]
  );

  const handleSubmitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !user) return;

    setSubmitError(null);
    setSubmitMessage(null);

    const cleanTitle = sanitizeText(title, BLUEPRINT_LIMITS.incidentTitleMax);
    const cleanLocation = sanitizeText(
      locationNote,
      BLUEPRINT_LIMITS.incidentLocationNoteMax
    );
    const cleanDescription = sanitizeText(
      description,
      BLUEPRINT_LIMITS.incidentDescriptionMax
    );
    const cleanAuthorName = sanitizeText(
      profile?.displayName || user.displayName || "FlowTact Commuter",
      BLUEPRINT_LIMITS.displayNameMax
    );

    if (cleanTitle.length < 4) {
      setSubmitError("Enter an alert headline of at least 4 characters.");
      return;
    }
    if (cleanLocation.length < 2) {
      setSubmitError("Specify the chowk, sector, or loop affected.");
      return;
    }
    if (cleanDescription.length < 6) {
      setSubmitError("Provide a short description of at least 6 characters.");
      return;
    }

    const corridorMeta =
      ISLAMABAD_CORRIDORS.find((c) => c.id === corridorId) ??
      ISLAMABAD_CORRIDORS[0];

    const incidentId = `inc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `incidents/${incidentId}`;

    setSubmitting(true);
    try {
      await setDoc(doc(db, "incidents", incidentId), {
        corridorId,
        category,
        severity,
        title: cleanTitle,
        description: cleanDescription,
        locationNote: cleanLocation,
        lat: corridorMeta.coordinates.lat,
        lng: corridorMeta.coordinates.lng,
        status: "active",
        visibility: "public",
        upvotes: 0,
        authorUid: uid,
        authorName: cleanAuthorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setTitle("");
      setLocationNote("");
      setDescription("");
      setSubmitMessage("Road alert published to the live Islamabad stream.");
      setSubTab("feed");
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        setSubmitError("Could not publish alert. Verify your signed-in status.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Atomic Firestore writeBatch upvote matching hardened firestore.rules
  const handleUpvoteIncident = async (incident: TrafficIncidentDoc) => {
    if (!uid || incident.status === "cleared" || upvotedIds[incident.id]) return;

    setBusyId(incident.id);
    setFeedError(null);
    const upvoteDocRef = doc(db, "incidents", incident.id, "upvotes", uid);
    const incidentDocRef = doc(db, "incidents", incident.id);

    try {
      // Check if user already voted before submitting atomic batch
      const existingVote = await getDoc(upvoteDocRef);
      if (existingVote.exists()) {
        setUpvotedIds((prev) => ({ ...prev, [incident.id]: true }));
        setBusyId(null);
        return;
      }

      const batch = writeBatch(db);
      batch.set(upvoteDocRef, {
        voterUid: uid,
        incidentId: incident.id,
        createdAt: serverTimestamp(),
      });
      batch.update(incidentDocRef, {
        upvotes: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setUpvotedIds((prev) => ({ ...prev, [incident.id]: true }));
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `incidents/${incident.id}`
        );
      } catch {
        setFeedError(
          "Could not record confirmation (you may have already confirmed this alert)."
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkCleared = async (incident: TrafficIncidentDoc) => {
    if (!uid || incident.status === "cleared") return;
    setBusyId(incident.id);
    setFeedError(null);
    try {
      await updateDoc(doc(db, "incidents", incident.id), {
        status: "cleared",
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `incidents/${incident.id}`
        );
      } catch {
        setFeedError("Unable to mark alert as cleared.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteIncident = async (incidentId: string) => {
    if (!uid) return;
    setBusyId(incidentId);
    setFeedError(null);
    try {
      await deleteDoc(doc(db, "incidents", incidentId));
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `incidents/${incidentId}`
        );
      } catch {
        setFeedError("Unable to remove that report.");
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Module 04 · Live Cloud Firestore Stream · Atomic Confirmations
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
            Community Alerts & ITP Advisory Hub
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Real-time crowd-verified roadblocks, VIP closures, and ITP FM 92.4
            diversion advisories across Islamabad & Rawalpindi.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Community alerts sections"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: "feed", label: `Live Incident Feed (${activeCount})` },
              { id: "report", label: "Submit Road Report" },
              { id: "advisories", label: "ITP FM 92.4 Advisories" },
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

      {/* SUB-TAB 1: LIVE INCIDENT FEED */}
      {subTab === "feed" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                <span>Corridor</span>
                <select
                  value={corridorFilter}
                  onChange={(e) => setCorridorFilter(e.target.value)}
                  className="bg-transparent font-semibold text-slate-950 focus:outline-none dark:bg-slate-950 dark:text-white"
                >
                  <option value="all">All 6 Corridors</option>
                  {ISLAMABAD_CORRIDORS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortName}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-1">
                {(["all", "active", "cleared"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      statusFilter === status
                        ? "bg-slate-900 text-white dark:bg-emerald-700"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSubTab("report")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Report Live Roadblock
            </button>
          </div>

          {submitMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
              {submitMessage}
            </div>
          )}

          {feedError && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
            >
              {feedError}
            </div>
          )}

          {loadingFeed ? (
            <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-900">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
              <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                Connecting to live Islamabad alert feed...
              </span>
            </div>
          ) : filteredIncidents.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <AlertTriangle className="mx-auto h-7 w-7 text-slate-400" />
              <h3 className="mt-3 font-display text-sm font-bold text-slate-950 dark:text-white">
                No Matching Community Alerts Right Now
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Roads matching your filter have no user-submitted disruptions
                yet. Spot a VIP convoy, sit-in, or accident? Submit the first
                verified report for fellow commuters.
              </p>
              <button
                type="button"
                onClick={() => setSubTab("report")}
                className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Submit Road Report
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredIncidents.map((item) => {
                const corridorMeta = ISLAMABAD_CORRIDORS.find(
                  (c) => c.id === item.corridorId
                );
                const categoryMeta = INCIDENT_CATEGORIES.find(
                  (c) => c.id === item.category
                );
                const severityMeta = SEVERITY_OPTIONS.find(
                  (s) => s.id === item.severity
                );
                const canManage = item.authorUid === uid || isAdminEmail;
                const isCleared = item.status === "cleared";
                const alreadyVoted = Boolean(upvotedIds[item.id]);

                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                          <span
                            className={
                              isCleared
                                ? "text-emerald-700 dark:text-emerald-400"
                                : severityMeta?.tone || "text-amber-600"
                            }
                          >
                            {isCleared
                              ? "Cleared"
                              : `${severityMeta?.label || item.severity} Severity`}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-600 dark:text-slate-300">
                            {corridorMeta?.name || item.corridorId}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {categoryMeta?.label || item.category}
                          </span>
                        </div>

                        <h3 className="mt-1.5 font-display text-base font-bold text-slate-950 dark:text-white">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {item.description}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            {item.locationNote}
                          </span>
                          <span>Reported by {item.authorName}</span>
                          <span className="font-mono tabular-nums">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleUpvoteIncident(item)}
                          disabled={
                            isCleared || alreadyVoted || busyId === item.id
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                            alreadyVoted
                              ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500/50 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "border-slate-200 text-slate-700 hover:border-emerald-600 hover:text-emerald-800 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-emerald-500"
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          {item.upvotes}
                        </button>

                        {onInspectCorridorOnMap && (
                          <button
                            type="button"
                            onClick={() =>
                              onInspectCorridorOnMap(item.corridorId)
                            }
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            Map
                          </button>
                        )}

                        {canManage && !isCleared && (
                          <button
                            type="button"
                            onClick={() => void handleMarkCleared(item)}
                            disabled={busyId === item.id}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-600 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Clear
                          </button>
                        )}

                        {canManage && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteIncident(item.id)}
                            disabled={busyId === item.id}
                            aria-label="Delete report"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:hover:border-red-800 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: SUBMIT ROAD REPORT */}
      {subTab === "report" && (
        <form
          onSubmit={(e) => void handleSubmitIncident(e)}
          className="max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
              Submit Live Islamabad Traffic Alert
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Verified alerts appear immediately to all signed-in twin-city
              commuters and analysts.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="inc-corridor"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Affected Corridor
              </label>
              <select
                id="inc-corridor"
                value={corridorId}
                onChange={(e) => setCorridorId(e.target.value as CorridorId)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {ISLAMABAD_CORRIDORS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="inc-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Incident Type
              </label>
              <select
                id="inc-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as IncidentCategory)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {INCIDENT_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Severity Level
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {SEVERITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSeverity(opt.id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    severity === opt.id
                      ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="inc-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Alert Headline
            </label>
            <input
              id="inc-title"
              type="text"
              required
              minLength={4}
              maxLength={BLUEPRINT_LIMITS.incidentTitleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Serena Chowk diverted for VIP movement"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="inc-location"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Exact Landmark / Chowk / Loop
            </label>
            <input
              id="inc-location"
              type="text"
              required
              minLength={2}
              maxLength={BLUEPRINT_LIMITS.incidentLocationNoteMax}
              value={locationNote}
              onChange={(e) => setLocationNote(e.target.value)}
              placeholder="e.g. Northbound Murree Rd loop approaching Faizabad"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="inc-desc"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Field Details & Suggested Bypass
            </label>
            <textarea
              id="inc-desc"
              required
              rows={3}
              minLength={6}
              maxLength={BLUEPRINT_LIMITS.incidentDescriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe queue length, affected lanes, and whether 9th Ave or Margalla Rd is flowing."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
            >
              {submitError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSubTab("feed")}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Publish Live Alert
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB 3: ITP FM 92.4 ADVISORIES */}
      {subTab === "advisories" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {ITP_ADVISORIES.map((adv) => (
            <div
              key={adv.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {adv.window}
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-slate-950 dark:text-white">
                    {adv.title}
                  </h3>
                </div>
                {adv.id === "itp-fm924" ? (
                  <Radio className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                )}
              </div>
              <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Scope: {adv.corridors}
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {adv.guidance}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
