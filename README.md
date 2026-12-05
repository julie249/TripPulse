# TripPulse — AI-Powered Travel Planner

TripPulse is a full-stack travel planning application that generates personalized day-by-day itineraries with Groq AI, interactive Leaflet maps, live OpenWeather data, PDF export, saved trips, and an AI travel chat assistant.

---

## Features

- **AI Trip Generator** (`/plan` → `/result`): Day-wise itinerary, local food, hotel suggestions, packing checklist, safety tips, and budget breakdown.
- **Persistent Results**: Generated itineraries persist in `sessionStorage` and saved trips load via `/result/:id`.
- **Interactive Maps**: Leaflet map with route polylines and Google Maps links.
- **Live Weather Widget**: Real-time weather lookup via OpenWeather.
- **AI Chat Assistant**: Floating chat widget + dedicated `/chat` page powered by Groq (with optional Gemini and offline fallback).
- **Auth & Saved Trips**: JWT + bcrypt authentication, saved trips dashboard with search/sort/delete, and profile analytics.
- **Theme System**: Light, Dark, and System theme modes with zero-flash pre-paint script and WCAG AA contrast tokens.

---

## Local Setup

### 1. Backend (`travel-backend`)

```bash
cd travel-backend
npm install
cp .env.example .env
```

Edit `travel-backend/.env` with your keys:

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (default `5000`) | Express server port |
| `MONGO_URI` | Recommended | MongoDB Atlas connection string (falls back to `travel-backend/data/store.json` if unreachable) |
| `JWT_SECRET` | Yes | Secret used to sign JWT auth tokens |
| `GROQ_API_KEY` | Yes | Groq API key for `/generate-trip` and `/chat` |
| `GEMINI_API_KEY` | Optional | Optional Gemini fallback for `/chat` |
| `WEATHER_API_KEY` | Yes | OpenWeather API key for `/weather` |
| `CLIENT_ORIGIN` | Yes | Comma-separated allowed CORS origins (e.g. `http://localhost:5173,https://trippulse-frontend.onrender.com`) |

Start the backend:

```bash
npm start
```

### 2. Frontend (`travel-frontend`)

```bash
cd travel-frontend
npm install
cp .env.example .env
```

Edit `travel-frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

---

## Deployment Guide

### Backend (Render Web Service)
1. Root Directory: `travel-backend`
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Environment Variables:
   - `MONGO_URI` — **Important**: the previous `cluster0.7tmcx03.mongodb.net` cluster is dead (`ENOTFOUND`). Create a new MongoDB Atlas cluster and paste the new SRV URI here.
   - `JWT_SECRET`
   - `GROQ_API_KEY`
   - `WEATHER_API_KEY`
   - `CLIENT_ORIGIN` (e.g. `https://trippulse-frontend.onrender.com`)
   - `GEMINI_API_KEY` (optional)
   - `PORT` (Render sets this automatically)

### Frontend (Render Static Site / Vercel / Netlify)
1. Root Directory: `travel-frontend`
2. Build Command: `npm install && npm run build`
3. Publish Directory: `dist`
4. Environment Variables:
   - `VITE_API_URL` = your deployed backend URL (e.g. `https://trippulse-11nu.onrender.com`)
5. **SPA Rewrites**:
   - `public/_redirects` (`/* /index.html 200`) handles Netlify and Render Static Site rewrites.
   - `vercel.json` handles Vercel SPA rewrites.
   - On Render Static Site, you can also add a Rewrite rule `/*` → `/index.html` in Redirects/Rewrites so deep links like `/result` and `/saved` never 404.
