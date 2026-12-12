# SCALE MAP — Project Structure, Logs & GitHub Guide

This document catalogs every file, backend endpoint, database collection, security rule, and engineering change log for **SCALE MAP** so the full codebase can be pushed cleanly to GitHub.

---

## 1. Where the Backend Lives

SCALE MAP has a full Node.js + Express + TypeScript backend in two coordinated places:

1. **Unified Full-Stack Entrypoint (`/server.ts`) & Vercel Serverless Entry (`/api/index.ts`)**
   - `/server.ts` runs on port `3000` (`npm run dev` via `tsx server.ts`, or `npm start` via `node server.ts`).
   - `/api/index.ts` exports the Express backend as a Vercel Serverless Function configured via `/vercel.json`.
   - Both mount all `/api/*` backend routes from `/backend/src/app.ts` first, while `/server.ts` serves Vite dev / compiled `/dist` SPA.
2. **Standalone Cloud Run Backend (`/backend/`)**
   - `/backend/src/server.ts` — Standalone Express entrypoint (`PORT=8080`)
   - `/backend/src/app.ts` — Express middleware, security headers, CORS, `/api` router mount
   - `/backend/src/routes/api.ts` — API route definitions:
     - `GET /api/health`
     - `POST /api/auth/verify`
     - `POST /api/ai/analyze-profile`
     - `POST /api/ai/generate-roadmap`
     - `POST /api/research/search`
     - `POST /api/places/search`
     - `GET /api/admin/status`
   - `/backend/src/controllers/aiController.ts` — Profile analysis & roadmap HTTP handlers
   - `/backend/src/controllers/researchController.ts` — Google Search grounding HTTP handler
   - `/backend/src/controllers/placesController.ts` — Google Places API (New) HTTP handler
   - `/backend/src/controllers/platformController.ts` — Health, auth verification, and admin status handlers
   - `/backend/src/services/geminiService.ts` — `@google/genai` integration (`gemini-3.5-flash-lite`, structured JSON schemas, Google Search grounding)
   - `/backend/src/services/placesService.ts` — Google Places API (New) `places:searchText` integration
   - `/backend/src/middleware/auth.ts` — Firebase ID token verification & admin role gate
   - `/backend/src/middleware/validate.ts` — Strict input sanitization & URL validation
   - `/backend/src/config/env.ts` — Environment configuration loader
   - `/backend/src/config/firebase.ts` — Firebase Admin token verifier initialization
   - `/backend/src/config/gemini.ts` — Shared `GoogleGenAI` client
   - `/backend/Dockerfile`, `/backend/package.json`, `/backend/tsconfig.json`, `/backend/.env.example`

---

## 2. Frontend File Inventory (`/src/`)

- `/src/App.tsx` — Root router, `ErrorBoundary`, `AuthProvider`, and Google Maps quota banner
- `/src/main.tsx` — React root + Google Maps auth/quota global listeners
- `/src/index.css` — Tailwind CSS v4 tokens, Stitch UI surface & typography rules
- `/src/types/index.ts` — Shared TypeScript interfaces
- `/src/context/AuthContext.tsx` — Firebase Auth state, profile, roadmap, and milestone loader
- `/src/components/AppShell.tsx` — Responsive workspace sidebar, top bar, and mobile drawer
- `/src/components/ErrorBoundary.tsx` — Graceful runtime & Firestore error boundary
- `/src/lib/firebase.ts` — Firebase App, Auth, Firestore (`firestoreDatabaseId`), Storage, and error helpers
- `/src/lib/api.ts` — Authenticated `fetch` wrapper for `/api/*` endpoints
- `/src/data/demoCatalog.ts` — Explicitly labeled `DEMO DATA` starter organizations, courses, and opportunities
- `/src/pages/` (All 17 Application Views):
  1. `LandingPage.tsx`
  2. `AuthPage.tsx`
  3. `OnboardingPage.tsx`
  4. `ProfileAnalysisPage.tsx`
  5. `DashboardPage.tsx`
  6. `LifeMapPage.tsx`
  7. `RoadmapDetailsPage.tsx`
  8. `OrganizationsPage.tsx`
  9. `OrganizationDetailsPage.tsx`
  10. `OrgPortalPage.tsx`
  11. `CoursesPage.tsx`
  12. `LearningWorkspacePage.tsx`
  13. `OpportunitiesPage.tsx`
  14. `ProgressTrackingPage.tsx`
  15. `StudentProfilePage.tsx`
  16. `SettingsPage.tsx`
  17. `AdminDashboardPage.tsx`

---

## 3. Database & Security Files

- `/firebase-applet-config.json` — Provisioned Firebase web config (`gen-lang-client-0072254736`)
- `/firebase-blueprint.json` — Canonical Firestore entity & collection schema
- `/firestore.rules` — Hardened Firestore security rules (owner isolation, pending verification gates, admin allowlist)
- `/security_spec.md` — Security design specification
- `/firestore.rules.test.ts` — Security rule test scenarios
- `/eslint.config.js` — ESLint config with `@firebase/eslint-plugin-security-rules`

---

## 4. Engineering & Fix Changelog

- **Initial Build**: Provisioned Firebase Auth + Firestore, provisioned Google Maps/Places API, scaffolded `/backend` + `/server.ts`, authored hardened `firestore.rules` (ESLint clean & deployed), and built all 17 frontend views.
- **Fix 1 — Roadmap Creation Permissions (`ProfileAnalysisPage.tsx`)**: Split roadmap creation and milestone batch-writes into sequential steps (`setDoc` parent roadmap first, then `writeBatch` milestones) so `exists(parentRoadmap)` in `firestore.rules` evaluates to `true`.
- **Fix 2 — Gemini Latency & Error Handling (`geminiService.ts`, `aiController.ts`, `researchController.ts`)**: Switched text/JSON roadmap generation to `gemini-3.5-flash-lite` with transient retry logic (reducing response time from ~45–90s to ~10–15s) and added clear HTTP `401` / `403` / `429` error handling.
- **Fix 3 — Stitch UI Upgrade & Repo Documentation (`index.css`, `AppShell.tsx`, `LandingPage.tsx`, `DashboardPage.tsx`, `ProfileAnalysisPage.tsx`)**: Added Stitch-inspired surface tokens, subtle radial backdrop hierarchy, 5-stage Life Map visual progression card, crisp hairline dividers, progress bars, loading/retry states, updated `.gitignore`, and created `PROJECT_LOGS.md`.
- **Fix 4 — Vercel Serverless & GitHub Deployment Support (`/api/index.ts`, `/vercel.json`, `backend/src/config/env.ts`, `src/lib/api.ts`)**: Added Vercel Serverless Express entrypoint (`/api/index.ts`), SPA & `/api/*` rewrites (`vercel.json` with `maxDuration: 60` and `firebase-applet-config.json` bundled), and automatic Vercel preview/production CORS support.
- **Fix 5 — Concrete Action Paths, Bano Qabil Spotlight & Email/Admin Auth (`geminiService.ts`, `ProfileAnalysisPage.tsx`, `CoursesPage.tsx`, `AuthContext.tsx`, `AuthPage.tsx`, `firestore.rules`, `env.ts`)**: Added `recommendedActionPlan` (`placesToGo`, `coursesToTake`, `eventsToAttend`) in Gemini profile diagnostics, prominently featured **Bano Qabil Pakistan (`banoqabil.pk`)** for 100% free tech courses, added Firebase Email/Password sign-up/sign-in/reset/verification, and added `ceo@sfaimarketing.site` to the verified admin allowlist (zero hardcoded passwords).
- **Fix 6 — Complete Stitch UI Unification Across All 17 Views (`src/index.css`, all `/src/pages/*.tsx`)**: Added Stitch atmospheric dot-grid canvas, specular `stitch-panel` borders, unified `rounded-2xl` surface hierarchy, segmented filter controls, and clean hairline-divided data lists across every workspace screen.

---

## 5. Why GitHub Only Showed `README.md` & How to Push Everything

This AI Studio environment is not directly logged into your GitHub account (`git` is not initialized inside the container), so edits made here—including **`PROJECT_LOGS.md`**—remain in your AI Studio workspace until you sync them:

1. **Option A (AI Studio Top-Bar `GitHub` Button — Fastest)**:
   - Click the **GitHub** button in the top toolbar of AI Studio (next to `Versions`) to connect your repository and push **all** workspace files (including `PROJECT_LOGS.md`, `src/`, `backend/`, `api/`, `vercel.json`, and `README.md`).
2. **Option B (Push via Local Terminal / Git CLI)**:
   ```bash
   # Inside your downloaded project folder:
   git init
   git add .
   git commit -m "Add complete SCALE MAP full-stack frontend, Express backend, and Vercel config"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
   git push -u origin main --force
   ```
   > **Security Rule:** NEVER commit `.env` or real secret API keys to GitHub (`.gitignore` already excludes `.env*` while keeping `.env.example`). Keep `firebase-applet-config.json` (non-secret public Firebase web config) in the repo.

---

## 6. Vercel Deployment Checklist (GitHub → Vercel)

Once pushed to GitHub and connected to Vercel:

1. **Add Environment Variables in Vercel** (**Project Settings → Environment Variables**):
   - `GEMINI_API_KEY` — Your Gemini API key from Google AI Studio
   - `VITE_GOOGLE_MAPS_API_KEY` — Browser key for Google Maps JS API
   - `GOOGLE_MAPS_SERVER_API_KEY` — Server key for Google Places API (New)
   - `FIREBASE_PROJECT_ID` — `gen-lang-client-0072254736`
   - `ADMIN_EMAILS` — `hack.projects.att@gmail.com,ceo@sfaimarketing.site`
2. **Authorize Your Vercel Domain in Firebase**:
   - Open **Firebase Console → Authentication → Settings → Authorized domains** and add your `*.vercel.app` domain so Google Sign-In works on Vercel.
3. **Redeploy** in Vercel after saving Environment Variables so `VITE_*` browser variables and serverless secrets take effect.
