export type TrafficScenarioId = "am_rush" | "midday" | "pm_peak" | "vip_protocol";

export interface CorridorScenarioMetrics {
  congestionIndex: number; // 0-100
  avgSpeedKmh: number;
  delayMinutes: number;
  status: "Free Flow" | "Moderate" | "Heavy" | "Severe";
  activeAdvisory: string;
}

export interface IslamabadCorridor {
  id: string;
  name: string;
  shortName: string;
  sectors: string;
  lengthKm: number;
  coordinates: { lat: number; lng: number };
  primaryBottleneck: string;
  rootCauses: string[];
  itpBypassRoutes: string[];
  peakWindows: string;
  hourlyProfile: number[]; // 24h index (0-23) normalized traffic index 20-100
  svgPath: string;
  labelPoint: { x: number; y: number };
  scenarios: Record<TrafficScenarioId, CorridorScenarioMetrics>;
}

export interface TrafficScenarioMeta {
  id: TrafficScenarioId;
  label: string;
  timeLabel: string;
  summary: string;
}

export const TRAFFIC_SCENARIOS: TrafficScenarioMeta[] = [
  {
    id: "am_rush",
    label: "Morning Surge",
    timeLabel: "08:30 AM PKT",
    summary:
      "Rawalpindi inbound tidal flow converges on Faizabad, Zero Point, and H-8 school corridors.",
  },
  {
    id: "midday",
    label: "Midday Flow",
    timeLabel: "01:30 PM PKT",
    summary:
      "Steady arterial speeds across Srinagar Highway with localized commercial friction in Blue Area and F-8.",
  },
  {
    id: "pm_peak",
    label: "Evening Outbound",
    timeLabel: "05:45 PM PKT",
    summary:
      "Heavy outbound exodus from Red Zone, Blue Area, and G-sectors toward Expressway, Koral, and Shaheen Chowk.",
  },
  {
    id: "vip_protocol",
    label: "VIP & Red Zone Closure",
    timeLabel: "Protocol Alert",
    summary:
      "Rolling security closures on Srinagar Highway and Serena Chowk force ITP diversions onto Margalla Rd and 9th Ave.",
  },
];

export const ISLAMABAD_CORRIDORS: IslamabadCorridor[] = [
  {
    id: "faizabad",
    name: "Faizabad Interchange",
    shortName: "Faizabad",
    sectors: "I-8 · H-8 · Rawalpindi Gateway",
    lengthKm: 4.8,
    coordinates: { lat: 33.6626, lng: 73.0847 },
    primaryBottleneck: "Twin-City Merger & Murree Road Loop",
    rootCauses: [
      "Daily Rawalpindi-to-Islamabad commuter funnel",
      "Inter-city public transport terminal spillover",
      "Frequent socio-political sit-ins and security cordons",
    ],
    itpBypassRoutes: [
      "Ninth Avenue via I-8 / I-9 Service Road",
      "Old Airport Road & Rawal Road connector",
      "H-8 Underpass internal sector diversion",
    ],
    peakWindows: "07:45–09:45 AM · 04:30–07:30 PM",
    hourlyProfile: [
      28, 22, 20, 21, 26, 38, 56, 82, 95, 84, 68, 64, 66, 70, 74, 79, 89, 97,
      93, 81, 67, 54, 43, 33,
    ],
    svgPath: "M 548 318 C 562 350, 578 382, 608 418",
    labelPoint: { x: 590, y: 368 },
    scenarios: {
      am_rush: {
        congestionIndex: 92,
        avgSpeedKmh: 16,
        delayMinutes: 26,
        status: "Severe",
        activeAdvisory: "Heavy inbound queue from Murree Rd; divert via 9th Avenue.",
      },
      midday: {
        congestionIndex: 58,
        avgSpeedKmh: 38,
        delayMinutes: 9,
        status: "Moderate",
        activeAdvisory: "Steady bus-bay friction along the southbound loop.",
      },
      pm_peak: {
        congestionIndex: 95,
        avgSpeedKmh: 14,
        delayMinutes: 31,
        status: "Severe",
        activeAdvisory: "Outbound bottleneck toward Rawalpindi; use Park Rd or Old Airport Rd.",
      },
      vip_protocol: {
        congestionIndex: 98,
        avgSpeedKmh: 8,
        delayMinutes: 42,
        status: "Severe",
        activeAdvisory: "Interchange loops restricted; follow ITP FM 92.4 detour via IJP Rd.",
      },
    },
  },
  {
    id: "zero-point",
    name: "Zero Point Interchange",
    shortName: "Zero Point",
    sectors: "G-7 · G-8 · H-8 · Shakarparian",
    lengthKm: 5.4,
    coordinates: { lat: 33.6938, lng: 73.0651 },
    primaryBottleneck: "Cloverleaf Merge (Srinagar Hwy × Expressway)",
    rootCauses: [
      "High-volume four-way cloverleaf lane weaving",
      "Convergence of Faisal Avenue office traffic and Expressway inbound streams",
      "Peak evening outbound queues backing from Faizabad",
    ],
    itpBypassRoutes: [
      "Faisal Avenue via G-7/G-8 service connectors",
      "7th Avenue northbound to Jinnah Avenue",
      "Suhrawardy Road toward Rawal Dam",
    ],
    peakWindows: "08:00–09:45 AM · 04:45–07:00 PM",
    hourlyProfile: [
      24, 19, 18, 19, 23, 33, 52, 76, 89, 78, 62, 57, 61, 64, 68, 74, 86, 93,
      88, 72, 56, 44, 34, 27,
    ],
    svgPath: "M 452 246 C 482 262, 512 288, 548 318",
    labelPoint: { x: 486, y: 266 },
    scenarios: {
      am_rush: {
        congestionIndex: 86,
        avgSpeedKmh: 22,
        delayMinutes: 19,
        status: "Heavy",
        activeAdvisory: "Northbound cloverleaf ramp saturated toward Blue Area.",
      },
      midday: {
        congestionIndex: 49,
        avgSpeedKmh: 48,
        delayMinutes: 5,
        status: "Free Flow",
        activeAdvisory: "Normal arterial throughput across all four loops.",
      },
      pm_peak: {
        congestionIndex: 90,
        avgSpeedKmh: 19,
        delayMinutes: 24,
        status: "Severe",
        activeAdvisory: "Southbound merge backed up from Faizabad; consider 9th Ave bypass.",
      },
      vip_protocol: {
        congestionIndex: 84,
        avgSpeedKmh: 24,
        delayMinutes: 21,
        status: "Heavy",
        activeAdvisory: "Eastbound Srinagar ramp intermittently held for delegation transit.",
      },
    },
  },
  {
    id: "expressway",
    name: "Islamabad Expressway",
    shortName: "Expressway",
    sectors: "Koral · Khanna Pul · Sohan · Zero Point",
    lengthKm: 14.2,
    coordinates: { lat: 33.6352, lng: 73.1128 },
    primaryBottleneck: "Khanna Pul & Koral Chowk Funnel",
    rootCauses: [
      "Suburban commuter inflows from Gulberg, DHA, Bahria, and Chak Shahzad",
      "Heavy commercial vehicle restrictions and merge compression",
      "High-speed merging friction around Sohan and Khanna bridges",
    ],
    itpBypassRoutes: [
      "Lehtrar Road & Park Road toward Rawal Chowk",
      "Old Airport Road via Chaklala Scheme III",
      "GT Road to Motorway M-1 / Srinagar link",
    ],
    peakWindows: "07:30–09:30 AM · 04:30–07:30 PM",
    hourlyProfile: [
      30, 24, 22, 23, 29, 42, 64, 86, 94, 80, 64, 59, 62, 66, 70, 77, 88, 95,
      91, 79, 64, 51, 41, 33,
    ],
    svgPath: "M 608 418 C 650 452, 702 478, 768 504",
    labelPoint: { x: 690, y: 468 },
    scenarios: {
      am_rush: {
        congestionIndex: 91,
        avgSpeedKmh: 24,
        delayMinutes: 28,
        status: "Severe",
        activeAdvisory: "Koral to Khanna Pul moving slow; Park Rd saves ~11 min.",
      },
      midday: {
        congestionIndex: 52,
        avgSpeedKmh: 58,
        delayMinutes: 6,
        status: "Moderate",
        activeAdvisory: "Smooth expressway cruising with minor slowdowns at Sohan exit.",
      },
      pm_peak: {
        congestionIndex: 93,
        avgSpeedKmh: 21,
        delayMinutes: 30,
        status: "Severe",
        activeAdvisory: "Heavy outbound traffic past Faizabad toward Koral Chowk.",
      },
      vip_protocol: {
        congestionIndex: 76,
        avgSpeedKmh: 34,
        delayMinutes: 16,
        status: "Heavy",
        activeAdvisory: "Heavy vehicles held at Rawat/Koral checkpoints during alert window.",
      },
    },
  },
  {
    id: "srinagar-highway",
    name: "Srinagar Highway",
    shortName: "Srinagar Hwy",
    sectors: "New Airport · G-13 · G-9 · Zero Point · Serena",
    lengthKm: 18.5,
    coordinates: { lat: 33.6884, lng: 73.0289 },
    primaryBottleneck: "Peshawar Mor (G-9) & Serena Chowk Approach",
    rootCauses: [
      "Primary airport-to-diplomatic enclave VIP & delegation corridor",
      "Metro Bus feeder transfers around Peshawar Mor & G-11/G-13",
      "Rolling security closures during state visits and international matches",
    ],
    itpBypassRoutes: [
      "G-8 / G-9 Service Road East & West",
      "Margalla Road parallel east-west arterial",
      "Jinnah Avenue via 9th Avenue connector",
    ],
    peakWindows: "08:00–10:00 AM · 04:30–06:45 PM",
    hourlyProfile: [
      22, 18, 17, 18, 22, 31, 49, 73, 85, 76, 61, 58, 60, 63, 67, 73, 83, 88,
      82, 69, 54, 42, 32, 26,
    ],
    svgPath: "M 92 310 C 218 294, 344 268, 452 246 C 516 232, 578 216, 632 204",
    labelPoint: { x: 256, y: 274 },
    scenarios: {
      am_rush: {
        congestionIndex: 78,
        avgSpeedKmh: 36,
        delayMinutes: 14,
        status: "Heavy",
        activeAdvisory: "Eastbound buildup approaching Peshawar Mor and Zero Point.",
      },
      midday: {
        congestionIndex: 42,
        avgSpeedKmh: 66,
        delayMinutes: 3,
        status: "Free Flow",
        activeAdvisory: "Clear east-west highway flow toward Islamabad International Airport.",
      },
      pm_peak: {
        congestionIndex: 82,
        avgSpeedKmh: 32,
        delayMinutes: 17,
        status: "Heavy",
        activeAdvisory: "Westbound peak flow toward G-11, G-13, and Motorway M-1.",
      },
      vip_protocol: {
        congestionIndex: 96,
        avgSpeedKmh: 10,
        delayMinutes: 38,
        status: "Severe",
        activeAdvisory: "Security convoy movement active; divert via Margalla Rd or G-9 Service Rd.",
      },
    },
  },
  {
    id: "blue-area-red-zone",
    name: "Blue Area & Red Zone",
    shortName: "Blue Area / Serena",
    sectors: "Jinnah Ave · F-6 · F-7 · Serena Chowk · Constitution Ave",
    lengthKm: 7.6,
    coordinates: { lat: 33.7182, lng: 73.0714 },
    primaryBottleneck: "Serena / Dhokri Chowk & D-Chowk Entry",
    rootCauses: [
      "Federal ministries, corporate headquarters, and banking spine rush hours",
      "Serena Chowk / Dhokri infrastructure bottlenecks & Murree Rd merge",
      "Sudden Red Zone security gates (Express Chowk, NADRA Chowk, Marriott)",
    ],
    itpBypassRoutes: [
      "Ayub Chowk (Marriott) for authorized Red Zone entry",
      "Margalla Road northern perimeter bypass",
      "Club Road & Kashmir Chowk southern swing",
    ],
    peakWindows: "08:30–10:15 AM · 04:00–06:30 PM",
    hourlyProfile: [
      18, 15, 14, 15, 18, 25, 42, 69, 88, 84, 71, 68, 72, 74, 76, 82, 91, 89,
      78, 63, 49, 36, 26, 20,
    ],
    svgPath: "M 328 192 C 412 174, 514 156, 628 148",
    labelPoint: { x: 472, y: 152 },
    scenarios: {
      am_rush: {
        congestionIndex: 84,
        avgSpeedKmh: 21,
        delayMinutes: 18,
        status: "Heavy",
        activeAdvisory: "Jinnah Avenue office arrival surge; 7th Ave approach slow.",
      },
      midday: {
        congestionIndex: 62,
        avgSpeedKmh: 34,
        delayMinutes: 8,
        status: "Moderate",
        activeAdvisory: "Commercial parking churn along Fazal-e-Haq Road.",
      },
      pm_peak: {
        congestionIndex: 88,
        avgSpeedKmh: 18,
        delayMinutes: 22,
        status: "Heavy",
        activeAdvisory: "Red Zone & Blue Area exit peak; use Margalla Rd westbound.",
      },
      vip_protocol: {
        congestionIndex: 97,
        avgSpeedKmh: 9,
        delayMinutes: 35,
        status: "Severe",
        activeAdvisory: "Express & NADRA Chowk restricted; access via Margalla Rd / Ayub Chowk.",
      },
    },
  },
  {
    id: "ijp-margalla-h8",
    name: "IJP Road, H-8 & Margalla",
    shortName: "H-8 / Margalla",
    sectors: "H-8 Education Hub · IJP Road · F-8 · Shaheen Chowk · E-11",
    lengthKm: 13.0,
    coordinates: { lat: 33.6795, lng: 73.0462 },
    primaryBottleneck: "H-8 School District & Shaheen Chowk Merge",
    rootCauses: [
      "Concentrated school, college, and university drop-off/pick-up surges in H-8 & F-8",
      "Heavy twin-city commercial traffic along IJP (Karnal Sher Khan Shaheed) Road",
      "Evening Shaheen Chowk / E-11 bottlenecks along Margalla foothills",
    ],
    itpBypassRoutes: [
      "9th Avenue elevated corridor between IJP and Margalla",
      "F-10 / G-10 Sector Service Roads for E-11 commutes",
      "Srinagar Highway express lanes during school dispersal",
    ],
    peakWindows: "07:30–08:45 AM · 01:30–02:45 PM · 04:45–07:00 PM",
    hourlyProfile: [
      21, 18, 17, 18, 22, 34, 58, 91, 86, 65, 55, 54, 62, 83, 81, 69, 82, 92,
      85, 68, 51, 39, 30, 24,
    ],
    svgPath: "M 164 398 C 292 384, 418 358, 548 318",
    labelPoint: { x: 344, y: 374 },
    scenarios: {
      am_rush: {
        congestionIndex: 89,
        avgSpeedKmh: 19,
        delayMinutes: 21,
        status: "Severe",
        activeAdvisory: "H-8 educational hub & IJP interchange peak school-run congestion.",
      },
      midday: {
        congestionIndex: 79,
        avgSpeedKmh: 26,
        delayMinutes: 15,
        status: "Heavy",
        activeAdvisory: "1:30–2:30 PM school dispersal surge across H-8 and F-8 service roads.",
      },
      pm_peak: {
        congestionIndex: 87,
        avgSpeedKmh: 20,
        delayMinutes: 20,
        status: "Heavy",
        activeAdvisory: "Shaheen Chowk & IJP westbound congestion toward E-11 / Pir Wadhai.",
      },
      vip_protocol: {
        congestionIndex: 72,
        avgSpeedKmh: 31,
        delayMinutes: 13,
        status: "Moderate",
        activeAdvisory: "Absorbing overflow diverted from Srinagar Highway.",
      },
    },
  },
];

export interface PlatformModulePreview {
  id: string;
  phase: string;
  title: string;
  subtitle: string;
  audience: string;
  capabilities: string[];
  subModules: string[];
}

export const PLATFORM_MODULES: PlatformModulePreview[] = [
  {
    id: "live-map",
    phase: "Module 01",
    title: "Live Islamabad Map & Corridor Intelligence",
    subtitle: "Google Maps–powered real-time arterial visibility across all ICT sectors.",
    audience: "Commuters · Traffic Analysts",
    capabilities: [
      "Live Google Maps Traffic Layer centered on Islamabad & Rawalpindi",
      "Advanced corridor markers for Faizabad, Zero Point, Serena, and Airport links",
      "Instant sector jumps and Red Zone / VIP protocol closure overlays",
    ],
    subModules: ["Live Traffic Map", "VIP & Red Zone Closures", "Bottleneck Radar"],
  },
  {
    id: "smart-commute",
    phase: "Module 02",
    title: "Smart Commute & ITP Detour Planner",
    subtitle: "Compare primary highways against official bypasses before you leave.",
    audience: "Twin-City Commuters",
    capabilities: [
      "Pakistan-biased Google Places autocomplete for sectors, housing societies, and offices",
      "Real-time route comparison via Google Routes API (Expressway vs 9th Ave / Margalla Rd)",
      "Firebase-synced personal daily commutes with one-click live ETA re-check",
    ],
    subModules: ["Route Optimizer", "Saved Daily Commutes", "ITP Diversion Playbooks"],
  },
  {
    id: "forecasting-studio",
    phase: "Module 03",
    title: "Predictive Pattern & AI Forecasting Studio",
    subtitle: "24-hour sequence forecasting calibrated to Islamabad's rush curves.",
    audience: "Analysts · Urban Planners",
    capabilities: [
      "Train 24-hour sliding-window sequence models per corridor with live MSE/RMSE telemetry",
      "Simulate weekday office rushes, H-8 school dispersal peaks, and VIP protocol shockwaves",
      "Identify exact 15–45 minute departure shifts that cut travel time",
    ],
    subModules: ["24h Corridor Forecast", "Peak Window Matrix", "Model Calibration"],
  },
  {
    id: "community-hub",
    phase: "Module 04",
    title: "Community Alerts & ITP Advisory Hub",
    subtitle: "Crowd-verified twin-city roadblock intelligence backed by Firebase.",
    audience: "Commuters · Analysts",
    capabilities: [
      "Report live VIP convoys, sit-ins, waterlogging, underpass works, or breakdowns",
      "Community upvote verification and analyst lifecycle management (Active → Cleared)",
      "Consolidated ITP FM 92.4 diversion guidance and heavy-vehicle entry rules",
    ],
    subModules: ["Live Incident Feed", "Submit Road Report", "Protocol Advisories"],
  },
  {
    id: "twin-city-analytics",
    phase: "Module 05",
    title: "Twin-City Analytics & Transit Insights",
    subtitle: "Quantified corridor reliability and Metro/EV bus relief reporting.",
    audience: "Traffic Planners · Civic Researchers",
    capabilities: [
      "Corridor travel-time reliability benchmarks across Islamabad's 6 major arterials",
      "Public transit relief modeling incorporating 150,000+ daily Metro & CDA EV bus riders",
      "One-click CSV dataset export for municipal planning and academic research",
    ],
    subModules: ["Corridor Reliability", "Metro & EV Relief Impact", "Reports & Export"],
  },
];

export interface IslamabadFaqItem {
  question: string;
  answer: string;
}

export const ISLAMABAD_FAQ_ITEMS: IslamabadFaqItem[] = [
  {
    question: "What is FlowTact Islamabad and who built it?",
    answer:
      "FlowTact Islamabad is an AI-powered urban traffic pattern prediction and Google Maps corridor intelligence platform engineered specifically for Islamabad and Rawalpindi, Pakistan. It is a civic AI product of VisionTact (visiontact.com), conceptualized by AI product builder and founder Saqib Masood (saqibmasood.com).",
  },
  {
    question: "Which Islamabad traffic bottlenecks does FlowTact Islamabad monitor and forecast?",
    answer:
      "FlowTact models and forecasts congestion across Islamabad's six highest-impact corridors: Faizabad Interchange, Zero Point Interchange, Islamabad Expressway (Koral to Khanna Pul), Srinagar Highway (New Islamabad International Airport to Serena Chowk), Blue Area / Jinnah Avenue & Red Zone, and IJP Road alongside the H-8 school district and Margalla Road.",
  },
  {
    question: "How does FlowTact help during sudden VIP movements and Red Zone road closures?",
    answer:
      "Unlike generic map apps that react only after queues form, FlowTact pairs Google Maps real-time routing with Islamabad-specific ITP diversion playbooks and Firebase crowd-verified alerts—guiding commuters cleanly onto alternate corridors such as Margalla Road, Ninth Avenue, Suhrawardy Road, Club Road, and Old Airport Road.",
  },
  {
    question: "When are the worst traffic rush hours in Islamabad and Rawalpindi?",
    answer:
      "Primary twin-city rush windows occur weekdays from 7:45 AM to 9:45 AM (inbound toward central Islamabad, Blue Area, and H-8 educational institutions) and 4:30 PM to 7:30 PM (outbound toward Rawalpindi, Koral, and Shaheen Chowk), with a secondary midday school dispersal surge between 1:30 PM and 2:45 PM around H-8 and F-8.",
  },
  {
    question: "Can both daily commuters and urban traffic analysts use FlowTact Islamabad?",
    answer:
      "Yes. After signing in with Google, users can tailor their workspace as a Daily Commuter (saved routes, detour planner, live incident alerts) or a Traffic Analyst (24-hour sequence model calibration, corridor reliability benchmarks, and CSV data export).",
  },
];
