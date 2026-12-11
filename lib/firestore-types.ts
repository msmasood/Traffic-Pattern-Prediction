export type UserPersona = "commuter" | "analyst";
export type WorkspaceTheme = "dark" | "light";

export type CorridorId =
  | "faizabad"
  | "zero-point"
  | "expressway"
  | "srinagar-highway"
  | "blue-area-red-zone"
  | "ijp-margalla-h8";

export type IncidentCategory =
  | "vip_protocol"
  | "protest_blockade"
  | "construction"
  | "accident"
  | "school_rush"
  | "weather_hazard";

export type IncidentSeverity = "moderate" | "heavy" | "severe";
export type IncidentStatus = "active" | "verified" | "cleared";

// Verbatim constraints synchronized with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  displayNameMax: 100,
  emailMax: 254,
  photoURLMax: 500,
  sectorMax: 80,
  routeLabelMax: 80,
  addressLabelMax: 160,
  bypassMax: 120,
  incidentTitleMax: 120,
  incidentDescriptionMax: 500,
  incidentLocationNoteMax: 120,
  idPattern: /^[a-zA-Z0-9_-]+$/,
} as const;

export const ISLAMABAD_SECTORS = [
  "F-6 / Blue Area",
  "F-7 / Jinnah Super",
  "F-8 / Exchange Chowk",
  "F-10 / F-11 Markaz",
  "G-6 / Melody / Red Zone",
  "G-8 / Zero Point",
  "G-9 / Peshawar Mor",
  "G-11 / G-13 / Srinagar Hwy",
  "H-8 / H-9 Education Hub",
  "I-8 / Faizabad",
  "E-11 / Margalla Foothills",
  "DHA / Bahria Town (Expressway)",
  "Chak Shahzad / Park Road",
  "Rawalpindi Saddar / Chaklala",
  "New Islamabad International Airport",
] as const;

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  persona: UserPersona;
  homeSector: string;
  workSector: string;
  preferredCorridor: CorridorId;
  preferredTheme: WorkspaceTheme;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedRouteDoc {
  id: string;
  ownerId: string;
  label: string;
  originLabel: string;
  destinationLabel: string;
  originLat: number;
  originLng: number;
  destinationLat: number;
  destinationLng: number;
  preferredBypass: string;
  lastDurationMin: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrafficIncidentDoc {
  id: string;
  corridorId: CorridorId;
  category: IncidentCategory;
  severity: IncidentSeverity;
  title: string;
  description: string;
  locationNote: string;
  lat: number;
  lng: number;
  status: IncidentStatus;
  visibility: "public";
  upvotes: number;
  authorUid: string;
  authorName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ForecastRunDoc {
  id: string;
  ownerId: string;
  corridorId: CorridorId;
  scenario: "am_rush" | "midday" | "pm_peak" | "vip_protocol";
  epochs: number;
  seqLen: number;
  finalMse: number;
  finalRmse: number;
  peakPredictedVolume: number;
  createdAt?: unknown;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}
