# FlowTact Islamabad by VisionTact

**Production Domain:** `https://flowtact.visiontact.com`  
**Organization:** [VisionTact](https://visiontact.com) — All Rights Reserved  
**Product Concept:** [Saqib Masood](https://saqibmasood.com)

FlowTact Islamabad is an AI-powered urban traffic pattern prediction, live Google Maps corridor intelligence, smart detour planning, and crowd-verified ITP alert platform engineered specifically for Islamabad and Rawalpindi, Pakistan.

## Core Modules
1. **Live Islamabad Map & Corridor Intelligence** — Google Maps live TrafficLayer, 6 monitored Islamabad arterials (Faizabad, Zero Point, Islamabad Expressway, Srinagar Highway, Blue Area / Red Zone, IJP / H-8), and VIP/Red Zone checkpoints.
2. **Smart Commute & ITP Detour Planner** — Pakistan-biased Places API (New) autocomplete, Google Routes API (`TRAFFIC_AWARE`) alternative bypasses, official ITP diversion playbooks, and Cloud Firestore saved daily commutes.
3. **Predictive Pattern & AI Forecasting Studio** — 24-hour sliding-window neural sequence forecasting across all 6 corridors and 4 operational scenarios with Cloud Firestore run telemetry.
4. **Community Alerts & ITP Advisory Hub** — Real-time Cloud Firestore roadblock & VIP convoy reporting, atomic upvote verification, analyst status lifecycle, and ITP FM 92.4 protocol advisories.
5. **Twin-City Analytics & Transit Insights** — Corridor travel-time reliability benchmarks, Metro Bus & CDA EV bus relief simulator, and CSV dataset exports.

## Local Development
```bash
npm install
npm run dev
```

## Hostinger Deployment (`flowtact.visiontact.com`)

### 1. Build & Start Commands (Hostinger Node.js Web App)
- **Node.js Version:** `20.x` or `22.x`
- **Build Command:** `npm run build`
- **Start Command:** `npm run start` (binds automatically to `0.0.0.0` and Hostinger's `PORT`, defaulting to `3000`)

### 2. Required Environment Variables on Hostinger
Configure the following in Hostinger hPanel → Environment Variables (see `.env.example`):

**Option A — Demo Mode (No Google Maps Billing Required):**
```bash
NEXT_PUBLIC_APP_URL=https://flowtact.visiontact.com
APP_URL=https://flowtact.visiontact.com
MAPS_DEMO_MODE=true
NODE_ENV=production
```
With `MAPS_DEMO_MODE=true` (or `GOOGLE_MAPS_API_KEY` left blank), Module 1 and Module 2 automatically run the built-in **Interactive Islamabad Demo Map**, curated 26-location Islamabad/Rawalpindi place search, and ITP bypass detour router — with full Firebase Google Sign-In, Cloud Firestore saved commutes, 24-hour AI forecasting, community alerts, and analytics all working 100% live.

**Option B — Live Google Maps Platform (Optional Future Upgrade):**
```bash
NEXT_PUBLIC_APP_URL=https://flowtact.visiontact.com
APP_URL=https://flowtact.visiontact.com
MAPS_DEMO_MODE=false
GOOGLE_MAPS_API_KEY=<your-google-maps-platform-api-key>
NODE_ENV=production
```
> **Security Note:** `GOOGLE_MAPS_API_KEY` is never rendered into public HTML. It is issued exclusively to signed-in Firebase users via `POST /api/maps-session` after cryptographic RS256 ID token verification and same-origin validation.

### 3. Firebase Console Setup (Required for Google Sign-In)
1. Open **Firebase Console** → **Authentication** → **Settings** → **Authorized domains**.
2. Click **Add domain** and add:
   - `flowtact.visiontact.com`
3. Firestore security rules are defined in `firestore.rules` and already aligned with `firebase-applet-config.json`.

### 4. Google Cloud Console Setup (Required for Maps API Key Security)
1. Open **Google Cloud Console** → **APIs & Services** → **Credentials** → select your Google Maps API key.
2. Under **Application restrictions**, select **Websites (HTTP referrers)** and add:
   - `https://flowtact.visiontact.com/*`
3. Under **API restrictions**, restrict the key strictly to:
   - **Maps JavaScript API**
   - **Places API (New)**
   - **Routes API**
