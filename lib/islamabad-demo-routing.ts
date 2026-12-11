import { ISLAMABAD_CORRIDORS } from "@/lib/islamabad-corridors";

export interface DemoPlaceEntry {
  id: string;
  label: string;
  formattedAddress: string;
  category: string;
  lat: number;
  lng: number;
  keywords: string[];
}

export interface DemoRoutePolylineOption {
  index: number;
  summary: string;
  distanceKm: number;
  durationMin: number;
  staticDurationMin: number;
  trafficDelayMin: number;
  labels: string[];
  warnings: string[];
  path: Array<{ lat: number; lng: number }>;
}

export const ISLAMABAD_DEMO_PLACES: DemoPlaceEntry[] = [
  {
    id: "faizabad",
    label: "Faizabad Interchange",
    formattedAddress: "Murree Rd & Islamabad Expy, I-8 / Rawalpindi Border",
    category: "Interchange",
    lat: 33.6626,
    lng: 73.0847,
    keywords: ["faizabad", "i-8", "murree road", "rawalpindi", "metro"],
  },
  {
    id: "zero-point",
    label: "Zero Point Interchange",
    formattedAddress: "Srinagar Highway & Faisal Avenue, G-7 / H-8, Islamabad",
    category: "Interchange",
    lat: 33.6938,
    lng: 73.0652,
    keywords: ["zero point", "srinagar", "faisal avenue", "shakarparian"],
  },
  {
    id: "blue-area",
    label: "Blue Area (Jinnah Avenue)",
    formattedAddress: "Jinnah Avenue, F-6 / F-7 Commercial Spine, Islamabad",
    category: "Commercial Hub",
    lat: 33.7182,
    lng: 73.0714,
    keywords: ["blue area", "jinnah avenue", "centaurus", "f-6", "f-7", "office"],
  },
  {
    id: "red-zone-serena",
    label: "Serena Chowk & Red Zone",
    formattedAddress: "Khayaban-e-Suhrawardy & Constitution Ave, Islamabad",
    category: "Civic / Diplomatic",
    lat: 33.7136,
    lng: 73.1011,
    keywords: ["serena", "red zone", "constitution", "d-chowk", "diplomatic", "secretariat"],
  },
  {
    id: "faisal-mosque",
    label: "Faisal Mosque & E-7 Foothills",
    formattedAddress: "Shah Faisal Avenue, Sector E-8 / Margalla Hills, Islamabad",
    category: "Landmark",
    lat: 33.7297,
    lng: 73.0372,
    keywords: ["faisal mosque", "e-7", "e-8", "margalla"],
  },
  {
    id: "f6-super",
    label: "F-6 Markaz (Super Market)",
    formattedAddress: "Sector F-6, Islamabad",
    category: "Sector Markaz",
    lat: 33.7302,
    lng: 73.0764,
    keywords: ["f-6", "f6", "super market", "kohsar"],
  },
  {
    id: "f7-jinnah",
    label: "F-7 Markaz (Jinnah Super)",
    formattedAddress: "Sector F-7, Islamabad",
    category: "Sector Markaz",
    lat: 33.7215,
    lng: 73.0561,
    keywords: ["f-7", "f7", "jinnah super", "safa gold"],
  },
  {
    id: "f8-markaz",
    label: "F-8 Markaz & District Courts",
    formattedAddress: "Sector F-8, Islamabad",
    category: "Sector Markaz",
    lat: 33.7104,
    lng: 73.0405,
    keywords: ["f-8", "f8", "kacheri", "margalla road"],
  },
  {
    id: "f10-markaz",
    label: "F-10 Markaz & Fatima Jinnah Park",
    formattedAddress: "Sector F-10, Islamabad",
    category: "Sector Markaz",
    lat: 33.6967,
    lng: 73.0124,
    keywords: ["f-10", "f10", "f-9 park", "fatima jinnah"],
  },
  {
    id: "f11-markaz",
    label: "F-11 Markaz",
    formattedAddress: "Sector F-11, Islamabad",
    category: "Sector Markaz",
    lat: 33.6844,
    lng: 72.9896,
    keywords: ["f-11", "f11", "golra"],
  },
  {
    id: "g8-pims",
    label: "PIMS Hospital (G-8/3)",
    formattedAddress: "Ibn-e-Sina Road, Sector G-8, Islamabad",
    category: "Medical / Sector",
    lat: 33.7024,
    lng: 73.0537,
    keywords: ["pims", "g-8", "g8", "hospital", "centaurus"],
  },
  {
    id: "g9-karachi-co",
    label: "G-9 Markaz (Karachi Company)",
    formattedAddress: "Sector G-9, Peshawar Mor, Islamabad",
    category: "Commercial Hub",
    lat: 33.6886,
    lng: 73.0338,
    keywords: ["g-9", "g9", "karachi company", "peshawar mor"],
  },
  {
    id: "g11-markaz",
    label: "G-11 Markaz",
    formattedAddress: "Sector G-11, Srinagar Highway Access, Islamabad",
    category: "Sector Markaz",
    lat: 33.6686,
    lng: 72.9997,
    keywords: ["g-11", "g11", "srinagar"],
  },
  {
    id: "g13-markaz",
    label: "G-13 / Kashmir Highway",
    formattedAddress: "Sector G-13, West Islamabad",
    category: "Residential Sector",
    lat: 33.6493,
    lng: 72.9612,
    keywords: ["g-13", "g13", "g-14", "airport link"],
  },
  {
    id: "h8-education",
    label: "H-8 Education Hub & Shifa Hospital",
    formattedAddress: "Sector H-8, Pitras Bukhari Rd, Islamabad",
    category: "Education / Medical",
    lat: 33.6795,
    lng: 73.0631,
    keywords: ["h-8", "h8", "shifa", "schools", "colleges", "beaconhouse"],
  },
  {
    id: "nust-h12",
    label: "NUST Campus (Sector H-12)",
    formattedAddress: "Srinagar Highway, Sector H-12, Islamabad",
    category: "University",
    lat: 33.6426,
    lng: 72.9904,
    keywords: ["nust", "h-12", "h12", "university"],
  },
  {
    id: "i8-markaz",
    label: "I-8 Markaz",
    formattedAddress: "Sector I-8, Islamabad",
    category: "Sector Markaz",
    lat: 33.6683,
    lng: 73.0748,
    keywords: ["i-8", "i8", "kachnar park"],
  },
  {
    id: "ijp-pir-wadhai",
    label: "IJP Road / Pir Wadhai Mor",
    formattedAddress: "Karnal Sher Khan Shaheed Rd, I-9 / I-10, Islamabad",
    category: "Arterial",
    lat: 33.6531,
    lng: 73.0352,
    keywords: ["ijp", "i-9", "i-10", "pir wadhai", "9th avenue"],
  },
  {
    id: "e11-shaheen",
    label: "E-11 & Shaheen Chowk",
    formattedAddress: "Sector E-11 / Margalla Avenue, Islamabad",
    category: "Residential Sector",
    lat: 33.7001,
    lng: 72.9765,
    keywords: ["e-11", "e11", "shaheen chowk", "margalla avenue", "d-12"],
  },
  {
    id: "khanna-pul",
    label: "Khanna Pul (Islamabad Expressway)",
    formattedAddress: "Islamabad Expressway, Rawalpindi / ICT",
    category: "Expressway Bottleneck",
    lat: 33.6288,
    lng: 73.1112,
    keywords: ["khanna", "khanna pul", "expressway", "tramri", "lehtrar"],
  },
  {
    id: "koral-chowk",
    label: "Koral Interchange (Expressway)",
    formattedAddress: "Islamabad Expressway, Koral / Chaklala, Islamabad",
    category: "Expressway Interchange",
    lat: 33.5994,
    lng: 73.1286,
    keywords: ["koral", "expressway", "airport road", "gulberg"],
  },
  {
    id: "dha-phase-2",
    label: "DHA Phase 2 (GT Road / Expressway)",
    formattedAddress: "Defence Housing Authority Phase 2, Islamabad",
    category: "Housing Society",
    lat: 33.5326,
    lng: 73.1578,
    keywords: ["dha", "dha 2", "gt road", "t-chowk", "giga mall"],
  },
  {
    id: "bahria-phase-7",
    label: "Bahria Town Phase 7",
    formattedAddress: "Bahria Expressway, Rawalpindi / Islamabad",
    category: "Housing Society",
    lat: 33.5269,
    lng: 73.0956,
    keywords: ["bahria", "bahria town", "phase 7", "phase 8"],
  },
  {
    id: "saddar-rwp",
    label: "Saddar Rawalpindi (Metro Terminus)",
    formattedAddress: "Kashmir Rd & The Mall, Rawalpindi",
    category: "Twin-City Hub",
    lat: 33.5982,
    lng: 73.0531,
    keywords: ["saddar", "rawalpindi", "mall road", "metro bus"],
  },
  {
    id: "chaklala-scheme-3",
    label: "Chaklala Scheme III / Nur Khan Base",
    formattedAddress: "Old Airport Road, Rawalpindi",
    category: "Twin-City Hub",
    lat: 33.6089,
    lng: 73.0964,
    keywords: ["chaklala", "scheme 3", "old airport", "nur khan"],
  },
  {
    id: "islamabad-airport",
    label: "Islamabad International Airport (ISB)",
    formattedAddress: "Airport Avenue via Srinagar Highway & M-1",
    category: "Airport",
    lat: 33.5607,
    lng: 72.8516,
    keywords: ["airport", "isb", "new airport", "motorway", "m-1", "m-2"],
  },
];

export function searchIslamabadDemoPlaces(query: string): DemoPlaceEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return ISLAMABAD_DEMO_PLACES.slice(0, 8);
  }

  return ISLAMABAD_DEMO_PLACES.filter((place) => {
    const haystack = [
      place.label,
      place.formattedAddress,
      place.category,
      ...place.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  }).slice(0, 8);
}

function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function buildCurvedPath(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  offsetFactor: number
): Array<{ lat: number; lng: number }> {
  const midLat = (origin.lat + destination.lat) / 2;
  const midLng = (origin.lng + destination.lng) / 2;
  const dLat = destination.lat - origin.lat;
  const dLng = destination.lng - origin.lng;
  const len = Math.hypot(dLat, dLng) || 0.01;

  // Perpendicular normal vector for realistic alternate road curvature
  const perpLat = (-dLng / len) * len * offsetFactor;
  const perpLng = (dLat / len) * len * offsetFactor;

  const ctrl1 = {
    lat: origin.lat + dLat * 0.33 + perpLat * 0.85,
    lng: origin.lng + dLng * 0.33 + perpLng * 0.85,
  };
  const ctrl2 = {
    lat: origin.lat + dLat * 0.67 + perpLat,
    lng: origin.lng + dLng * 0.67 + perpLng,
  };

  return [
    origin,
    ctrl1,
    { lat: midLat + perpLat * 1.05, lng: midLng + perpLng * 1.05 },
    ctrl2,
    destination,
  ];
}

export function computeIslamabadDemoRoutes(
  origin: { lat: number; lng: number; label: string },
  destination: { lat: number; lng: number; label: string }
): DemoRoutePolylineOption[] {
  const straightKm = Math.max(1.4, haversineKm(origin, destination));
  const roadKm = Number((straightKm * 1.28).toFixed(1));

  // Find closest corridor to the midpoint to tailor authentic ITP route names & congestion
  const mid = {
    lat: (origin.lat + destination.lat) / 2,
    lng: (origin.lng + destination.lng) / 2,
  };
  let nearest = ISLAMABAD_CORRIDORS[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const corridor of ISLAMABAD_CORRIDORS) {
    const d = haversineKm(mid, corridor.coordinates);
    if (d < bestDist) {
      bestDist = d;
      nearest = corridor;
    }
  }

  const amMetrics = nearest.scenarios.am_rush;
  const freeFlowSpeedKmh = 54;
  const primaryStaticMin = Math.max(
    4,
    Math.round((roadKm / freeFlowSpeedKmh) * 60)
  );
  const primaryDelayMin = Math.max(
    3,
    Math.round(amMetrics.delayMinutes * Math.min(1.15, Math.max(0.45, roadKm / 14)))
  );
  const primaryDurationMin = primaryStaticMin + primaryDelayMin;

  // Alternate 1: Official ITP Bypass (slightly longer distance, lower peak delay)
  const bypassKm = Number((roadKm * 1.11).toFixed(1));
  const bypassStaticMin = Math.max(
    5,
    Math.round((bypassKm / 50) * 60)
  );
  const bypassDelayMin = Math.max(2, Math.round(primaryDelayMin * 0.45));
  const bypassDurationMin = bypassStaticMin + bypassDelayMin;

  // Alternate 2: Secondary Sector Boulevard
  const scenicKm = Number((roadKm * 1.18).toFixed(1));
  const scenicStaticMin = Math.max(
    6,
    Math.round((scenicKm / 46) * 60)
  );
  const scenicDelayMin = Math.max(2, Math.round(primaryDelayMin * 0.58));
  const scenicDurationMin = scenicStaticMin + scenicDelayMin;

  const bypassName = nearest.itpBypassRoutes[0] ?? "Ninth Avenue & Margalla Rd";
  const secondaryBypass =
    nearest.itpBypassRoutes[1] ?? "Sector Service Boulevard";

  const options: DemoRoutePolylineOption[] = [
    {
      index: 0,
      summary: `${nearest.shortName} Direct Arterial`,
      distanceKm: roadKm,
      durationMin: primaryDurationMin,
      staticDurationMin: primaryStaticMin,
      trafficDelayMin: primaryDelayMin,
      labels: ["Primary Arterial", "Simulated Rush Telemetry"],
      warnings: [amMetrics.activeAdvisory],
      path: buildCurvedPath(origin, destination, 0.06),
    },
    {
      index: 1,
      summary: bypassName,
      distanceKm: bypassKm,
      durationMin: bypassDurationMin,
      staticDurationMin: bypassStaticMin,
      trafficDelayMin: bypassDelayMin,
      labels:
        bypassDurationMin <= primaryDurationMin
          ? ["Recommended ITP Bypass", "Fastest Peak Detour"]
          : ["Official ITP Bypass"],
      warnings: [],
      path: buildCurvedPath(origin, destination, -0.22),
    },
    {
      index: 2,
      summary: secondaryBypass,
      distanceKm: scenicKm,
      durationMin: scenicDurationMin,
      staticDurationMin: scenicStaticMin,
      trafficDelayMin: scenicDelayMin,
      labels: ["Secondary Alternate"],
      warnings: [],
      path: buildCurvedPath(origin, destination, 0.24),
    },
  ];

  // Sort fastest first and re-index cleanly
  return options
    .sort((a, b) => a.durationMin - b.durationMin)
    .map((opt, idx) => ({ ...opt, index: idx }));
}
