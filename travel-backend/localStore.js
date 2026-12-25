import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

function readStore() {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { users: [], trips: [], shares: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      shares: Array.isArray(parsed.shares) ? parsed.shares : [],
    };
  } catch {
    return { users: [], trips: [], shares: [] };
  }
}

function writeStore(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export const localStore = {
  findUserByEmail(email) {
    const store = readStore();
    return store.users.find((u) => u.email === email) || null;
  },

  findUserById(id) {
    const store = readStore();
    return store.users.find((u) => u._id === id) || null;
  },

  createUser({
    name,
    email,
    password = null,
    googleId = null,
    authProvider = "local",
    avatar = null,
  }) {
    const store = readStore();
    const user = {
      _id: crypto.randomUUID(),
      name,
      email,
      password,
      googleId,
      authProvider,
      avatar,
      preferences: {
        currency: "INR",
        units: "metric",
        travelStyle: "Balanced",
      },
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    writeStore(store);
    return user;
  },

  updateUser(id, updates) {
    const store = readStore();
    const idx = store.users.findIndex((u) => u._id === id);
    if (idx === -1) return null;
    store.users[idx] = {
      ...store.users[idx],
      ...updates,
      preferences: {
        ...(store.users[idx].preferences || {}),
        ...(updates.preferences || {}),
      },
    };
    writeStore(store);
    return store.users[idx];
  },

  createTrip({ destination, days, budget, currency = "INR", trip, user, tags = [] }) {
    const store = readStore();
    const savedTrip = {
      _id: crypto.randomUUID(),
      destination,
      days,
      budget,
      currency,
      trip,
      user,
      favorite: false,
      tags,
      notes: "",
      checklist: [],
      expenses: [],
      order: store.trips.length,
      createdAt: new Date().toISOString(),
    };
    store.trips.push(savedTrip);
    writeStore(store);
    return savedTrip;
  },

  getTripsByUser(userId) {
    const store = readStore();
    return store.trips
      .filter((t) => t.user === userId)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || new Date(b.createdAt) - new Date(a.createdAt));
  },

  updateTrip(id, userId, updates) {
    const store = readStore();
    const idx = store.trips.findIndex((t) => t._id === id && t.user === userId);
    if (idx === -1) return null;
    store.trips[idx] = { ...store.trips[idx], ...updates };
    writeStore(store);
    return store.trips[idx];
  },

  deleteTrip(id, userId) {
    const store = readStore();
    const index = store.trips.findIndex((t) => t._id === id && t.user === userId);
    if (index === -1) return false;
    store.trips.splice(index, 1);
    writeStore(store);
    return true;
  },

  createShare(payload) {
    const store = readStore();
    const id = crypto.randomBytes(6).toString("hex");
    const record = {
      id,
      ...payload,
      createdAt: new Date().toISOString(),
    };
    store.shares.push(record);
    writeStore(store);
    return record;
  },

  getShare(id) {
    const store = readStore();
    return store.shares.find((s) => s.id === id) || null;
  },
};
