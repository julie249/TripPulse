import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Groq from "groq-sdk";
import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import { connectDB } from "./db.js";
import { localStore } from "./localStore.js";
import Trip from "./models/Trip.js";
import User from "./models/User.js";
import { protect } from "./middleware/auth.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DESTINATIONS_PATH = path.join(__dirname, "data", "destinations.json");
const JWT_SECRET = process.env.JWT_SECRET || "trippulse_dev_secret";

const groq = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null;

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const GROQ_MODELS = [
  process.env.GROQ_MODEL,
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
].filter(Boolean);

const isDbConnected = () => mongoose.connection.readyState === 1;

// In-memory TTL cache for weather, currency, and AI responses
const responseCache = new Map();

function getCached(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCache(key, value, ttlMs = 5 * 60 * 1000) {
  responseCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function loadDestinations() {
  try {
    return JSON.parse(fs.readFileSync(DESTINATIONS_PATH, "utf-8"));
  } catch {
    return [];
  }
}

function sendError(res, status, message) {
  return res.status(status).json({ success: false, message });
}

function createRateLimiter({ windowMs, max, label }) {
  const hits = new Map();
  return (req, res, next) => {
    const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";
    const now = Date.now();
    const record = hits.get(ip);

    if (!record || now > record.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      const retryAfterSec = Math.ceil((record.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfterSec));
      return sendError(
        res,
        429,
        `Too many ${label} requests. Please try again in ${retryAfterSec}s.`
      );
    }

    record.count += 1;
    return next();
  };
}

async function callGroq(messages, temperature = 0.8) {
  if (!groq) {
    throw new Error("Groq API key is missing");
  }
  let lastError;
  for (const model of GROQ_MODELS) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        messages,
        temperature,
      });
      const content = completion.choices[0]?.message?.content;
      if (content) return content;
    } catch (err) {
      lastError = err;
      console.warn(`Groq model ${model} failed:`, err.message);
    }
  }
  throw lastError || new Error("All Groq models failed");
}

function extractJson(raw) {
  const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
  }
  return JSON.parse(cleaned);
}

const app = express();
app.disable("x-powered-by");

// Security headers (Helmet-equivalent, zero extra dependencies)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "geolocation=(self), microphone=(self)");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  next();
});

function sanitizeInput(val) {
  if (typeof val === "string") return val.slice(0, 10000);
  if (Array.isArray(val)) return val.map(sanitizeInput);
  if (val && typeof val === "object") {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith("$") || k.includes(".")) continue;
      clean[k] = sanitizeInput(v);
    }
    return clean;
  }
  return val;
}

const allowedOrigins = (
  process.env.CLIENT_ORIGIN ||
  process.env.FRONTEND_URL ||
  "http://localhost:5173,https://trippulse-rho.vercel.app,https://trippulse-frontend.onrender.com"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS: Origin not allowed"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));
app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeInput(req.body);
  }
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - start;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`
    );
  });
  next();
});

const generateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  label: "AI generation",
});

const chatLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  label: "chat",
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  label: "authentication",
});

app.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    db: isDbConnected() ? "mongodb" : "local-fallback",
    timestamp: new Date().toISOString(),
  });
});

// CURATED DESTINATIONS
app.get("/destinations", (req, res) => {
  const { q, region, tag } = req.query;
  let items = loadDestinations();
  if (q) {
    const search = String(q).trim().toLowerCase();
    items = items.filter(
      (d) =>
        d.name.toLowerCase().includes(search) ||
        d.country.toLowerCase().includes(search)
    );
  }
  if (region && region !== "all") {
    items = items.filter((d) => d.region === region);
  }
  if (tag && tag !== "all") {
    items = items.filter((d) => (d.tags || []).includes(tag));
  }
  return res.json({ success: true, data: items });
});

// AI TRIP GENERATOR - GROQ
app.post("/generate-trip", generateLimiter, async (req, res) => {
  try {
    const { destination, days, budget, travelers, interests, style } = req.body;

    const cleanDest = typeof destination === "string" ? destination.trim() : "";
    const numDays = Number(days);
    const numBudget = Number(budget);
    const numTravelers = Number(travelers) || 1;
    const interestList = Array.isArray(interests)
      ? interests.filter(Boolean).join(", ")
      : typeof interests === "string"
        ? interests.trim()
        : "";

    if (!cleanDest) return sendError(res, 400, "Destination is required");
    if (!Number.isFinite(numDays) || numDays < 1 || numDays > 30) {
      return sendError(res, 400, "Days must be a number between 1 and 30");
    }
    if (!Number.isFinite(numBudget) || numBudget < 500) {
      return sendError(res, 400, "Budget must be at least ₹500");
    }

    const cacheKey = `trip:${cleanDest.toLowerCase()}:${numDays}:${numBudget}:${numTravelers}:${style || ""}:${interestList}`;
    const cached = getCached(cacheKey);
    if (cached) return res.json(cached);

    if (!process.env.GROQ_API_KEY) {
      return res.json(buildFallbackTrip(cleanDest, numDays, numBudget));
    }

    const prompt = `
You are an advanced AI travel planner.

Create a realistic, detailed, and unique ${numDays}-day itinerary for ${cleanDest} within ₹${numBudget} budget for ${numTravelers} travelers${style ? ` with a ${style} travel style` : ""}${interestList ? ` interested in ${interestList}` : ""}.

IMPORTANT RULES:
- Every day must contain DIFFERENT places.
- Mention REAL famous tourist places of the destination.
- Suggest REAL local food.
- Suggest REAL hotel types.
- Give realistic travel tips.
- Include latitude and longitude for places.
- Make itinerary practical and non-repetitive.
- Keep food, hotel, and tips different every day.

Return ONLY valid JSON. No markdown. No explanation.

JSON FORMAT:
{
  "destination": "${cleanDest}",
  "days": [
    {
      "day": 1,
      "places": [
        {
          "name": "Real Place Name",
          "lat": 0.0,
          "lng": 0.0
        }
      ],
      "food": ["real food1", "real food2"],
      "hotel": "real hotel suggestion",
      "tips": "real travel tips"
    }
  ],
  "budget_breakdown": {
    "stay": "",
    "food": "",
    "travel": ""
  },
  "packing": ["item1", "item2"],
  "best_time_to_visit": "",
  "safety_tips": ["tip1", "tip2"]
}
`;

    const raw = await callGroq([{ role: "user", content: prompt }], 0.8);
    const tripPlan = extractJson(raw);
    setCache(cacheKey, tripPlan, 10 * 60 * 1000);

    return res.json(tripPlan);
  } catch (err) {
    console.warn("Groq AI Error, returning structured fallback:", err.message);
    const cleanDest = typeof req.body?.destination === "string" ? req.body.destination.trim() : "Your Destination";
    const numDays = Math.min(30, Math.max(1, Number(req.body?.days) || 3));
    const numBudget = Math.max(500, Number(req.body?.budget) || 15000);
    return res.json(buildFallbackTrip(cleanDest, numDays, numBudget));
  }
});

function buildFallbackTrip(destination, numDays, numBudget) {
  const days = Array.from({ length: numDays }, (_, i) => ({
    day: i + 1,
    places: [
      { name: `${destination} Central Heritage Quarter`, lat: 0, lng: 0 },
      { name: `${destination} Scenic Viewpoint & Market`, lat: 0, lng: 0 },
    ],
    food: [`${destination} Local Thali / Specialty`, "Popular Street Cafe"],
    hotel: `Mid-range Boutique Stay in ${destination}`,
    tips: "Start early to avoid midday crowds and carry water.",
  }));
  return {
    destination,
    fallback: true,
    days,
    budget_breakdown: {
      stay: `₹${Math.round(numBudget * 0.45).toLocaleString("en-IN")}`,
      food: `₹${Math.round(numBudget * 0.25).toLocaleString("en-IN")}`,
      travel: `₹${Math.round(numBudget * 0.3).toLocaleString("en-IN")}`,
    },
    packing: ["ID / Passport", "Comfortable walking shoes", "Power bank", "Sunscreen"],
    best_time_to_visit: "October to March",
    safety_tips: ["Keep digital copies of documents", "Use verified local transport"],
  };
}

// REFINE TRIP (full or single day)
app.post("/refine-trip", generateLimiter, async (req, res) => {
  try {
    const { trip, instruction, dayNumber } = req.body;
    if (!trip || !trip.days) {
      return sendError(res, 400, "Valid trip object is required");
    }
    if (!instruction || typeof instruction !== "string") {
      return sendError(res, 400, "Refinement instruction is required");
    }

    const prompt = `
You are an expert AI travel planner. Update the following JSON itinerary according to the user's request: "${instruction.trim()}"${dayNumber ? ` (focus specifically on Day ${dayNumber})` : ""}.
Keep the exact same JSON schema: { destination, days: [{ day, places: [{ name, lat, lng }], food: [], hotel, tips }], budget_breakdown: { stay, food, travel }, packing: [], best_time_to_visit, safety_tips: [] }.
Return ONLY valid JSON.

CURRENT TRIP:
${JSON.stringify(trip)}
`;

    const raw = await callGroq([{ role: "user", content: prompt }], 0.7);
    const updated = extractJson(raw);
    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error("Refine Trip Error:", err.message);
    return sendError(res, 502, "Could not refine itinerary right now. Please try again.");
  }
});

// SMART PACKING LIST
app.post("/packing-list", generateLimiter, async (req, res) => {
  try {
    const { destination, days = 3, weatherCondition = "mild", activities = [] } = req.body;
    if (!destination) return sendError(res, 400, "Destination is required");

    const fallbackList = {
      essentials: ["ID / Passport", "Phone charger & power bank", "Reusable water bottle", "Medications"],
      clothing: [`${days} sets of breathable outfits`, "Comfortable walking shoes", "Light jacket / layer"],
      gear: ["Sunscreen", "Sunglasses", "Daypack"],
      documents: ["Hotel confirmation", "Travel tickets", "Emergency contacts"],
    };

    if (!process.env.GROQ_API_KEY) {
      return res.json({ success: true, data: fallbackList, fallback: true });
    }

    const prompt = `
Generate a categorized packing list for a ${days}-day trip to ${destination} (weather: ${weatherCondition}, activities: ${Array.isArray(activities) ? activities.join(", ") : activities}).
Return ONLY valid JSON in this exact shape:
{
  "essentials": ["..."],
  "clothing": ["..."],
  "gear": ["..."],
  "documents": ["..."]
}
`;
    const raw = await callGroq([{ role: "user", content: prompt }], 0.6);
    const parsed = extractJson(raw);
    return res.json({ success: true, data: parsed, fallback: false });
  } catch {
    return res.json({
      success: true,
      data: {
        essentials: ["ID / Passport", "Charger & power bank", "Medications"],
        clothing: ["Comfortable outfits", "Walking shoes", "Light jacket"],
        gear: ["Sunscreen", "Sunglasses", "Daypack"],
        documents: ["Bookings & tickets", "Travel insurance"],
      },
      fallback: true,
    });
  }
});

// DESTINATION COMPARISON
app.post("/compare", async (req, res) => {
  try {
    const { first, second } = req.body;
    if (!first || !second) {
      return sendError(res, 400, "Two destinations are required for comparison");
    }

    const all = loadDestinations();
    const findDest = (q) =>
      all.find(
        (d) =>
          d.id.toLowerCase() === String(q).toLowerCase() ||
          d.name.toLowerCase().includes(String(q).toLowerCase())
      );

    const destA = findDest(first) || { name: first, avgCost: 20000, bestMonths: "Oct – Mar", tags: ["Travel"], vibe: "Custom" };
    const destB = findDest(second) || { name: second, avgCost: 25000, bestMonths: "Nov – Feb", tags: ["Travel"], vibe: "Custom" };

    const getQuickWeather = async (city) => {
      if (!process.env.WEATHER_API_KEY) return null;
      try {
        const r = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${process.env.WEATHER_API_KEY}&units=metric`
        );
        const w = await r.json();
        if (Number(w.cod) !== 200) return null;
        return { temp: Math.round(w.main.temp), condition: w.weather[0].description };
      } catch {
        return null;
      }
    };

    const [weatherA, weatherB] = await Promise.all([
      getQuickWeather(destA.name),
      getQuickWeather(destB.name),
    ]);

    return res.json({
      success: true,
      data: {
        first: { ...destA, weather: weatherA },
        second: { ...destB, weather: weatherB },
      },
    });
  } catch (err) {
    return sendError(res, 500, err.message || "Comparison failed");
  }
});

// CURRENCY CONVERSION
app.get("/currency", async (req, res) => {
  const from = String(req.query.from || "INR").toUpperCase();
  const to = String(req.query.to || "USD").toUpperCase();
  const amount = Number(req.query.amount || 1);

  if (!Number.isFinite(amount) || amount < 0) {
    return sendError(res, 400, "Valid amount is required");
  }

  const cacheKey = `currency:${from}`;
  let rates = getCached(cacheKey);

  if (!rates) {
    try {
      const r = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`);
      const data = await r.json();
      if (data?.result === "success" && data?.rates) {
        rates = data.rates;
        setCache(cacheKey, rates, 60 * 60 * 1000);
      }
    } catch {
      // fallback below
    }
  }

  const fallbackInr = { INR: 1, USD: 0.012, EUR: 0.011, GBP: 0.0094, JPY: 1.82, AED: 0.044, THB: 0.42 };
  const rate = rates?.[to] ?? (from === "INR" ? fallbackInr[to] : null) ?? 1;

  return res.json({
    success: true,
    data: {
      from,
      to,
      amount,
      rate,
      converted: Number((amount * rate).toFixed(2)),
    },
  });
});

// ICS CALENDAR EXPORT
app.post("/export", (req, res) => {
  const { destination = "TripPulse Trip", days = [], startDate } = req.body;
  const baseDate = startDate ? new Date(startDate) : new Date();
  const formatIcsDate = (d) =>
    d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const events = (Array.isArray(days) ? days : [])
    .map((dayObj, idx) => {
      const dStart = new Date(baseDate);
      dStart.setDate(dStart.getDate() + idx);
      dStart.setHours(9, 0, 0, 0);
      const dEnd = new Date(dStart);
      dEnd.setHours(18, 0, 0, 0);
      const places = (dayObj.places || []).map((p) => p.name).join(", ");
      return [
        "BEGIN:VEVENT",
        `UID:trippulse-${idx}-${Date.now()}@trippulse.app`,
        `DTSTAMP:${formatIcsDate(new Date())}`,
        `DTSTART:${formatIcsDate(dStart)}`,
        `DTEND:${formatIcsDate(dEnd)}`,
        `SUMMARY:${destination} - Day ${dayObj.day || idx + 1}`,
        `DESCRIPTION:Places: ${places}\\nHotel: ${dayObj.hotel || "TBD"}`,
        "END:VEVENT",
      ].join("\r\n");
    })
    .join("\r\n");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TripPulse//AI Travel Planner//EN",
    events,
    "END:VCALENDAR",
  ].join("\r\n");

  return res.json({ success: true, data: { filename: `${destination.toLowerCase().replace(/\s+/g, "-")}.ics`, ics } });
});

// PUBLIC SHARE LINKS (exposes only public itinerary fields)
app.post("/share", async (req, res) => {
  try {
    const { destination, days, budget, trip } = req.body;
    if (!destination || !trip) {
      return sendError(res, 400, "Trip payload is required to share");
    }
    const share = localStore.createShare({
      destination: String(destination),
      days: Number(days) || trip?.days?.length || 1,
      budget: Number(budget) || 0,
      trip,
    });
    return res.status(201).json({ success: true, data: share });
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to create share link");
  }
});

app.get("/share/:id", (req, res) => {
  const share = localStore.getShare(req.params.id);
  if (!share) {
    return sendError(res, 404, "Shared itinerary not found");
  }
  return res.json({
    success: true,
    data: {
      id: share.id,
      destination: share.destination,
      days: share.days,
      budget: share.budget,
      trip: share.trip,
      createdAt: share.createdAt,
    },
  });
});

// REGISTER
app.post("/register", authLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!cleanName || !cleanEmail || !password) {
      return sendError(res, 400, "Name, email, and password are required");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return sendError(res, 400, "Please enter a valid email address");
    }
    if (String(password).length < 6) {
      return sendError(res, 400, "Password must be at least 6 characters");
    }

    const existingUser = isDbConnected()
      ? await User.findOne({ email: cleanEmail })
      : localStore.findUserByEmail(cleanEmail);

    if (existingUser) {
      return sendError(res, 409, "An account with this email already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = isDbConnected()
      ? await User.create({
          name: cleanName,
          email: cleanEmail,
          password: hashedPassword,
        })
      : localStore.createUser({
          name: cleanName,
          email: cleanEmail,
          password: hashedPassword,
        });

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        preferences: user.preferences,
      },
    });
  } catch (err) {
    return sendError(res, 500, err.message || "Registration failed");
  }
});

// LOGIN
app.post("/login", authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!cleanEmail || !password) {
      return sendError(res, 400, "Email and password are required");
    }

    const user = isDbConnected()
      ? await User.findOne({ email: cleanEmail })
      : localStore.findUserByEmail(cleanEmail);

    if (!user) {
      return sendError(res, 401, "Invalid email or password");
    }

    if (!user.password) {
      return sendError(
        res,
        401,
        "This account uses Google Sign-In. Please continue with Google."
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return sendError(res, 401, "Invalid email or password");
    }

    const token = jwt.sign({ id: user._id }, JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar || null,
        authProvider: user.authProvider || "local",
        preferences: user.preferences || { currency: "INR", units: "metric", travelStyle: "Balanced" },
      },
    });
  } catch (err) {
    return sendError(res, 500, err.message || "Login failed");
  }
});

// Verify Google ID token using Google's tokeninfo endpoint (strict iss/aud/exp/email_verified checks)
async function verifyGoogleIdToken(credential) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    const err = new Error("Google Sign-In is not configured on the server");
    err.status = 503;
    throw err;
  }

  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
  );

  if (!res.ok) {
    const err = new Error("Invalid or expired Google credential");
    err.status = 401;
    throw err;
  }

  const payload = await res.json();
  const validIssuers = ["https://accounts.google.com", "accounts.google.com"];
  if (!validIssuers.includes(payload.iss)) {
    const err = new Error("Invalid Google token issuer");
    err.status = 401;
    throw err;
  }
  if (payload.aud !== clientId) {
    const err = new Error("Google token audience mismatch");
    err.status = 401;
    throw err;
  }
  if (String(payload.email_verified) !== "true") {
    const err = new Error("Google account email is not verified");
    err.status = 401;
    throw err;
  }
  if (!payload.exp || Number(payload.exp) * 1000 <= Date.now()) {
    const err = new Error("Google credential has expired");
    err.status = 401;
    throw err;
  }
  if (!payload.sub || !payload.email) {
    const err = new Error("Google credential is missing required profile claims");
    err.status = 401;
    throw err;
  }

  return {
    googleId: String(payload.sub),
    email: String(payload.email).trim().toLowerCase(),
    name: String(payload.name || payload.email.split("@")[0]).trim(),
    avatar: payload.picture ? String(payload.picture) : null,
  };
}

// GOOGLE SIGN-IN
app.post("/auth/google", authLimiter, async (req, res) => {
  try {
    const credential =
      typeof req.body?.credential === "string" ? req.body.credential.trim() : "";

    if (!credential) {
      return sendError(res, 400, "Google credential token is required");
    }

    const googleProfile = await verifyGoogleIdToken(credential);

    let user = isDbConnected()
      ? await User.findOne({ email: googleProfile.email })
      : localStore.findUserByEmail(googleProfile.email);

    let isNewUser = false;

    if (user) {
      // Link Google account without overwriting existing password or creating duplicate
      const linkUpdates = {};
      if (!user.googleId) linkUpdates.googleId = googleProfile.googleId;
      if (!user.avatar && googleProfile.avatar) linkUpdates.avatar = googleProfile.avatar;

      if (Object.keys(linkUpdates).length > 0) {
        user = isDbConnected()
          ? await User.findByIdAndUpdate(user._id, linkUpdates, { new: true })
          : localStore.updateUser(user._id, linkUpdates);
      }
    } else {
      isNewUser = true;
      user = isDbConnected()
        ? await User.create({
            name: googleProfile.name,
            email: googleProfile.email,
            password: null,
            googleId: googleProfile.googleId,
            authProvider: "google",
            avatar: googleProfile.avatar,
          })
        : localStore.createUser({
            name: googleProfile.name,
            email: googleProfile.email,
            password: null,
            googleId: googleProfile.googleId,
            authProvider: "google",
            avatar: googleProfile.avatar,
          });
    }

    const token = jwt.sign({ id: user._id }, JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.status(isNewUser ? 201 : 200).json({
      success: true,
      message: isNewUser ? "Google account created" : "Google sign-in successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar || null,
        authProvider: user.authProvider || "google",
        preferences: user.preferences || {
          currency: "INR",
          units: "metric",
          travelStyle: "Balanced",
        },
      },
    });
  } catch (err) {
    const status = err.status || 500;
    return sendError(res, status, err.message || "Google sign-in failed");
  }
});

// PROFILE GET & UPDATE
app.get("/profile", protect, async (req, res) => {
  try {
    const user = isDbConnected()
      ? await User.findById(req.user.id).select("-password")
      : localStore.findUserById(req.user.id);

    if (!user) return sendError(res, 404, "User not found");

    return res.json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        preferences: user.preferences || { currency: "INR", units: "metric", travelStyle: "Balanced" },
      },
    });
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to load profile");
  }
});

app.put("/profile", protect, async (req, res) => {
  try {
    const { name, preferences } = req.body;
    const updates = {};
    if (typeof name === "string" && name.trim()) {
      updates.name = name.trim();
    }
    if (preferences && typeof preferences === "object") {
      updates.preferences = preferences;
    }

    const updated = isDbConnected()
      ? await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select("-password")
      : localStore.updateUser(req.user.id, updates);

    if (!updated) return sendError(res, 404, "User not found");

    return res.json({
      success: true,
      data: {
        id: updated._id,
        name: updated.name,
        email: updated.email,
        preferences: updated.preferences,
      },
    });
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to update profile");
  }
});

// SAVE TRIP
app.post("/save-trip", protect, async (req, res) => {
  try {
    const { destination, days, budget, currency = "INR", trip, tags = [] } = req.body;

    if (!destination || !days || !budget || !trip) {
      return sendError(res, 400, "Trip data is incomplete");
    }

    let savedTrip;
    if (isDbConnected()) {
      savedTrip = new Trip({
        destination,
        days: Number(days),
        budget: Number(budget),
        currency,
        trip,
        tags,
        user: req.user.id,
      });
      await savedTrip.save();
    } else {
      savedTrip = localStore.createTrip({
        destination,
        days: Number(days),
        budget: Number(budget),
        currency,
        trip,
        tags,
        user: req.user.id,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Trip saved successfully",
      trip: savedTrip,
    });
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to save trip");
  }
});

// GET SAVED TRIPS
app.get("/get-trips", protect, async (req, res) => {
  try {
    const trips = isDbConnected()
      ? await Trip.find({ user: req.user.id }).sort({ order: 1, createdAt: -1 })
      : localStore.getTripsByUser(req.user.id);

    return res.json(trips);
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to fetch trips");
  }
});

// GET SINGLE SAVED TRIP BY ID
app.get("/get-trip/:id", protect, async (req, res) => {
  try {
    let trip;
    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return sendError(res, 404, "Trip not found");
      }
      trip = await Trip.findOne({ _id: req.params.id, user: req.user.id });
    } else {
      trip = localStore
        .getTripsByUser(req.user.id)
        .find((t) => t._id === req.params.id);
    }

    if (!trip) return sendError(res, 404, "Trip not found");
    return res.json({ success: true, trip });
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to fetch trip");
  }
});

// UPDATE SAVED TRIP
app.put("/update-trip/:id", protect, async (req, res) => {
  try {
    const allowedFields = [
      "trip",
      "notes",
      "checklist",
      "expenses",
      "favorite",
      "tags",
      "order",
      "budget",
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    let updated;
    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return sendError(res, 404, "Trip not found");
      }
      updated = await Trip.findOneAndUpdate(
        { _id: req.params.id, user: req.user.id },
        updates,
        { new: true }
      );
    } else {
      updated = localStore.updateTrip(req.params.id, req.user.id, updates);
    }

    if (!updated) return sendError(res, 404, "Trip not found");
    return res.json({ success: true, trip: updated });
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to update trip");
  }
});

// DELETE TRIP
app.delete("/delete-trip/:id", protect, async (req, res) => {
  try {
    if (isDbConnected()) {
      const trip = await Trip.findOne({ _id: req.params.id, user: req.user.id });
      if (!trip) return sendError(res, 404, "Trip not found");
      await trip.deleteOne();
    } else {
      const deleted = localStore.deleteTrip(req.params.id, req.user.id);
      if (!deleted) return sendError(res, 404, "Trip not found");
    }

    return res.json({ success: true, message: "Trip deleted successfully" });
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to delete trip");
  }
});

// WEATHER
app.get("/weather", async (req, res) => {
  const city = typeof req.query.city === "string" ? req.query.city.trim() : "";
  if (!city) return sendError(res, 400, "City is required");
  if (!process.env.WEATHER_API_KEY) {
    return sendError(res, 503, "Weather service is not configured");
  }

  const cacheKey = `weather:${city.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${process.env.WEATHER_API_KEY}&units=metric`
    );
    const data = await response.json();

    if (!data || Number(data.cod) !== 200) {
      return sendError(res, 404, data?.message || "City not found");
    }

    const payload = {
      success: true,
      city: data.name,
      country: data.sys?.country || "",
      temperature: data.main.temp,
      feels_like: data.main.feels_like,
      condition: data.weather[0].description,
      icon: data.weather[0].icon,
      humidity: data.main.humidity,
      wind_speed: data.wind.speed,
    };
    setCache(cacheKey, payload, 10 * 60 * 1000);
    return res.json(payload);
  } catch (error) {
    console.error("Weather API Error:", error.message);
    return sendError(res, 502, "Weather service unavailable");
  }
});

// AI CHAT - GROQ PRIMARY, GEMINI OPTIONAL, BASIC FALLBACK
app.post("/chat", chatLimiter, async (req, res) => {
  const message =
    typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message) return sendError(res, 400, "Message is required");

  const lowerMessage = message.toLowerCase();
  const fallbackReply = () => {
    if (lowerMessage.includes("goa")) {
      return "Best time to visit Goa is November to February. The weather is pleasant, beaches are active, and water sports are available.";
    }
    if (lowerMessage.includes("budget") || lowerMessage.includes("cheap")) {
      return "To reduce travel budget: book tickets early, travel off-season, use public transport, and set a daily spending limit.";
    }
    if (lowerMessage.includes("pack") || lowerMessage.includes("packing")) {
      return "Pack ID proof, charger, power bank, medicines, comfortable shoes, weather-based clothes, and sunscreen.";
    }
    return `For "${message}", check local weather, set a daily budget, book central stays, and keep digital copies of your documents.`;
  };

  const prompt = `
You are TripPulse AI, a smart travel assistant.
Answer clearly in concise markdown bullet points.

User question: ${message}
`;

  try {
    if (process.env.GROQ_API_KEY) {
      try {
        const reply = await callGroq([{ role: "user", content: prompt }], 0.7);
        if (reply) return res.json({ success: true, reply, fallback: false });
      } catch (groqErr) {
        console.warn("Groq Chat Error:", groqErr.message);
      }
    }

    if (ai) {
      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.0-flash",
          contents: prompt,
        });
        if (response?.text) {
          return res.json({ success: true, reply: response.text, fallback: false });
        }
      } catch (geminiErr) {
        console.warn("Gemini Chat Error:", geminiErr.message);
      }
    }

    return res.json({ success: true, reply: fallbackReply(), fallback: true });
  } catch {
    return res.json({ success: true, reply: fallbackReply(), fallback: true });
  }
});

app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err.message);
  if (err.message?.startsWith("CORS:")) {
    return sendError(res, 403, err.message);
  }
  return sendError(res, 500, "Internal server error");
});

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== "test") {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  });
}

export default app;
