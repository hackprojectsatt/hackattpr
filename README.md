# SCALE MAP

**Discover your direction. Map your future. Take action.**

SCALE MAP is a full-stack AI student career and life-path discovery platform built with React, TypeScript, Tailwind CSS, Express.js, Google Gemini API (with Google Search grounding), Firebase (Authentication, Firestore, Storage), and Google Maps Platform (Maps JavaScript API & Places API New).

---

## Core Architecture

- **Frontend (`/src`)**: React 19 + TypeScript + Tailwind CSS v4 + Lucide icons + `@vis.gl/react-google-maps`.
- **Backend (`/backend` & `/server.ts`)**: Node.js 22 + Express + TypeScript.
  - `/server.ts` (project root) serves the Express API (`/api/*`) and Vite dev/static SPA together on port `3000`.
  - `/backend/src/` contains the full modular Express backend (`routes/api.ts`, `controllers/`, `services/geminiService.ts`, `services/placesService.ts`, `middleware/auth.ts`, `config/`) and standalone Cloud Run `Dockerfile`.
- **Documentation & Logs**: See [`PROJECT_LOGS.md`](./PROJECT_LOGS.md) for the complete file tree, API log, changelog, and GitHub push guide, and [`CLOUD_RUN_DEPLOYMENT.md`](./CLOUD_RUN_DEPLOYMENT.md) for Cloud Run instructions.
- **Database & Auth (`/firestore.rules`, `/firebase-blueprint.json`)**:
  - Firebase Authentication (Google Sign-In).
  - Cloud Firestore with strict schema validation, owner isolation, pending-verification gates for organizations/opportunities/courses, and admin role checks.
  - Firebase Storage for optional student portfolio/CV uploads (`users/{uid}/documents/*`).
- **AI & Live Research**:
  - Gemini profile diagnostic (`/api/ai/analyze-profile`) and structured roadmap generation (`/api/ai/generate-roadmap`).
  - Gemini with Google Search grounding (`/api/research/search`) returning live source URLs, eligibility, application steps, and research dates without fabricating unverified facts.
- **Google Maps & Places**:
  - Interactive Google Map with custom `AdvancedMarker` pins (`@vis.gl/react-google-maps`).
  - Server-side proxy (`/api/places/search`) calling Google Places API (New) `places:searchText`.

---

## Local Development Setup

### 1. Configure Environment Variables

Copy `.env.example` to `.env` (never commit `.env` or real secrets):

```bash
cp .env.example .env
```

Required environment variables:

| Variable | Scope | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server | Gemini API calls & Google Search grounding |
| `VITE_GOOGLE_MAPS_API_KEY` | Browser | Google Maps JavaScript API map rendering |
| `GOOGLE_MAPS_SERVER_API_KEY` | Server | Google Places API (New) server proxy |
| `FIREBASE_PROJECT_ID` | Server | Firebase ID token verification |
| `ADMIN_EMAILS` | Server | Comma-separated administrator email allowlist |
| `APP_URL` | Server | Public application origin URL |

### 2. Firebase Configuration & Security Rules

1. Ensure `firebase-applet-config.json` contains your Firebase web configuration (`projectId`, `appId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `storageBucket`).
2. Enable **Google** sign-in inside Firebase Console -> Authentication -> Sign-in method.
3. Deploy Firestore rules:
   ```bash
   firebase deploy --only firestore:rules
   ```
4. If using Firebase Storage document uploads on the Student Profile page, configure Storage security rules allowing authenticated owners to read/write `users/{userId}/documents/{allPaths=**}`.

### 3. Install Dependencies & Run

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

### 4. Production Build

```bash
npm run build
NODE_ENV=production npm start
```

---

## Transparency & Verification Policy

- **DEMO DATA**: Sample organizations, opportunities, and internal starter lessons in `src/data/demoCatalog.ts` are explicitly labeled `DEMO DATA` and never carry verified organization status.
- **Organization Verification Gate**: Newly registered organizations, opportunities, and courses default to `verificationStatus: "pending"` (or `status: "pending"`) enforced in `firestore.rules`. Only authenticated platform administrators can transition them to `verified` or `published`.
- **Grounded Search**: Google Search grounded results always preserve source links and research timestamps and omit fabricated deadlines or URLs.

---

## Deployment

- **Vercel (Full-Stack via GitHub Integration)**:
  - `vercel.json` and `api/index.ts` route all `/api/*` endpoints through Vercel Serverless Functions (`maxDuration: 60`) while serving the Vite SPA from `dist/`.
  - **Never commit secret API keys to GitHub.** Add `GEMINI_API_KEY`, `VITE_GOOGLE_MAPS_API_KEY`, `GOOGLE_MAPS_SERVER_API_KEY`, `FIREBASE_PROJECT_ID` (`gen-lang-client-0072254736`), and `ADMIN_EMAILS` inside **Vercel -> Project Settings -> Environment Variables**, then redeploy.
  - Add your `*.vercel.app` domain under **Firebase Console -> Authentication -> Settings -> Authorized domains** so Google Sign-In works on your live URL.
- **Google Cloud Run**: See [`CLOUD_RUN_DEPLOYMENT.md`](./CLOUD_RUN_DEPLOYMENT.md) for instructions on deploying `/backend` to Google Cloud Run and connecting Secret Manager.
