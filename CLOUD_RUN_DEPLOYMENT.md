# Deploying SCALE MAP to Google Cloud Run

SCALE MAP's `/backend` directory is structured as an independent, stateless Node.js 22 + Express + TypeScript service ready for Google Cloud Run.

---

## 1. Prerequisites

- Google Cloud CLI (`gcloud`) authenticated to your project (`gcloud auth login`)
- Enabled APIs:
  - Cloud Run API (`run.googleapis.com`)
  - Cloud Build API (`cloudbuild.googleapis.com`)
  - Secret Manager API (`secretmanager.googleapis.com`)
  - Generative Language API (`generativelanguage.googleapis.com`)
  - Places API (New) (`places.googleapis.com`)
  - Maps JavaScript API (`maps-backend.googleapis.com`)

```bash
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com \
  places.googleapis.com \
  maps-backend.googleapis.com
```

---

## 2. Store Sensitive Keys in Secret Manager

Never bake API keys into container images or `env.yaml` files.

```bash
printf '%s' "YOUR_GEMINI_API_KEY" | gcloud secrets create GEMINI_API_KEY --data-file=-
printf '%s' "YOUR_MAPS_SERVER_KEY" | gcloud secrets create GOOGLE_MAPS_SERVER_API_KEY --data-file=-
```

> **Key Restrictions**: Restrict `GOOGLE_MAPS_SERVER_API_KEY` to **Places API (New)** on the server, and restrict `VITE_GOOGLE_MAPS_API_KEY` by HTTP referrer to your frontend origin (`https://your-frontend-domain/*`) with **Maps JavaScript API**.

---

## 3. Build & Deploy `/backend` to Cloud Run

From the `/backend` directory:

```bash
cd backend

gcloud run deploy scale-map-api \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "NODE_ENV=production,FIREBASE_PROJECT_ID=YOUR_FIREBASE_PROJECT_ID,ADMIN_EMAILS=admin@yourdomain.com,CORS_ALLOWED_ORIGINS=https://your-frontend-domain.web.app" \
  --set-secrets "GEMINI_API_KEY=GEMINI_API_KEY:latest,GOOGLE_MAPS_SERVER_API_KEY=GOOGLE_MAPS_SERVER_API_KEY:latest"
```

Cloud Run builds `/backend/Dockerfile` (`node:22-alpine` multi-stage TypeScript build) and serves the Express API on port `8080`.

---

## 4. Deploy the Frontend SPA (or Unified Full-Stack Container)

### Option A: Unified Full-Stack App (Root `server.ts`)
You can build the Vite frontend (`npm run build`) and run `NODE_ENV=production npm start` (`node server.ts`) so a single container serves both `/api/*` and `dist/`.

### Option B: Firebase Hosting + Cloud Run `/backend`
1. Set `VITE_GOOGLE_MAPS_API_KEY` during `npm run build`.
2. Deploy `/dist` to Firebase Hosting (`firebase deploy --only hosting`) with a `/api/**` rewrite pointing to the `scale-map-api` Cloud Run service in `firebase.json`:
   ```json
   {
     "hosting": {
       "public": "dist",
       "rewrites": [
         { "source": "/api/**", "run": { "serviceId": "scale-map-api", "region": "us-central1" } },
         { "source": "**", "destination": "/index.html" }
       ]
     }
   }
   ```

---

## 5. Post-Deployment Checklist

1. Verify `GET https://<your-domain>/api/health` returns `geminiConfigured: true`, `firebaseConfigured: true`, and `placesConfigured: true`.
2. Add your production domain to **Firebase Console -> Authentication -> Settings -> Authorized domains**.
3. Verify `firestore.rules` is deployed (`firebase deploy --only firestore:rules`).
4. Confirm Google Maps HTTP referrer restrictions match your production domain.
