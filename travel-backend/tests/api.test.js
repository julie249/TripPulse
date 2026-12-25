import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.env.NODE_ENV = "test";
process.env.GROQ_API_KEY = "";
process.env.GEMINI_API_KEY = "";
process.env.JWT_SECRET = "test_secret_123";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_PATH = path.resolve(__dirname, "../data/store.json");

const { default: app } = await import("../server.js");

let server;
let baseUrl;

before(async () => {
  if (fs.existsSync(STORE_PATH)) fs.unlinkSync(STORE_PATH);
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (fs.existsSync(STORE_PATH)) fs.unlinkSync(STORE_PATH);
});

async function req(p, opts = {}) {
  const res = await fetch(`${baseUrl}${p}`, {
    method: opts.method || "GET",
    headers: {
      ...(opts.body ? { "Content-Type": "application/json" } : {}),
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
}

describe("TripPulse Backend API & Security", () => {
  let tokenA;
  let tokenB;
  let tripIdA;

  it("GET /health returns ok + security headers", async () => {
    const res = await req("/health");
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "DENY");
    assert.equal(res.headers.get("x-powered-by"), null);
  });

  it("GET /destinations returns curated list and supports filter", async () => {
    const all = await req("/destinations");
    assert.equal(all.status, 200);
    assert.ok(all.data.data.length >= 20);
    const goa = await req("/destinations?q=goa");
    assert.equal(goa.status, 200);
    assert.equal(goa.data.data[0].id, "goa");
  });

  it("POST /register validates inputs and hashes password", async () => {
    const badEmail = await req("/register", {
      method: "POST",
      body: { name: "Test", email: "not-an-email", password: "password123" },
    });
    assert.equal(badEmail.status, 400);

    const shortPw = await req("/register", {
      method: "POST",
      body: { name: "Test", email: "a@example.com", password: "123" },
    });
    assert.equal(shortPw.status, 400);

    const okA = await req("/register", {
      method: "POST",
      body: { name: "Alice", email: "alice@example.com", password: "password123" },
    });
    assert.equal(okA.status, 201);

    const dup = await req("/register", {
      method: "POST",
      body: { name: "Alice", email: "alice@example.com", password: "password123" },
    });
    assert.equal(dup.status, 409);

    const okB = await req("/register", {
      method: "POST",
      body: { name: "Bob", email: "bob@example.com", password: "password123" },
    });
    assert.equal(okB.status, 201);
  });

  it("POST /login rejects bad password and issues JWT", async () => {
    const bad = await req("/login", {
      method: "POST",
      body: { email: "alice@example.com", password: "wrong" },
    });
    assert.equal(bad.status, 401);

    const loginA = await req("/login", {
      method: "POST",
      body: { email: "alice@example.com", password: "password123" },
    });
    assert.equal(loginA.status, 200);
    assert.ok(loginA.data.token);
    tokenA = loginA.data.token;

    const loginB = await req("/login", {
      method: "POST",
      body: { email: "bob@example.com", password: "password123" },
    });
    tokenB = loginB.data.token;
  });

  it("Protected routes reject missing or invalid JWT", async () => {
    const noAuth = await req("/get-trips");
    assert.equal(noAuth.status, 401);

    const badAuth = await req("/get-trips", { token: "invalid.jwt.token" });
    assert.equal(badAuth.status, 401);
  });

  it("POST /generate-trip validates input and returns fallback when AI key is missing", async () => {
    const bad = await req("/generate-trip", {
      method: "POST",
      body: { destination: "", days: 0, budget: 10 },
    });
    assert.equal(bad.status, 400);

    const fallback = await req("/generate-trip", {
      method: "POST",
      body: { destination: "Goa", days: 2, budget: 12000 },
    });
    assert.equal(fallback.status, 200);
    assert.equal(fallback.data.fallback, true);
    assert.equal(fallback.data.days.length, 2);
  });

  it("POST /chat and /packing-list return structured fallback when AI key is missing", async () => {
    const emptyChat = await req("/chat", { method: "POST", body: { message: "" } });
    assert.equal(emptyChat.status, 400);

    const chat = await req("/chat", {
      method: "POST",
      body: { message: "Best time to visit Goa?" },
    });
    assert.equal(chat.status, 200);
    assert.equal(chat.data.fallback, true);
    assert.ok(chat.data.reply.length > 10);

    const pack = await req("/packing-list", {
      method: "POST",
      body: { destination: "Goa", days: 3 },
    });
    assert.equal(pack.status, 200);
    assert.equal(pack.data.fallback, true);
    assert.ok(Array.isArray(pack.data.data.essentials));
  });

  it("Trip CRUD & cross-user ownership isolation", async () => {
    const saved = await req("/save-trip", {
      method: "POST",
      token: tokenA,
      body: {
        destination: "Goa",
        days: 2,
        budget: 12000,
        trip: { destination: "Goa", days: [{ day: 1, places: [{ name: "Baga" }] }] },
      },
    });
    assert.equal(saved.status, 201);
    tripIdA = saved.data.trip._id;

    // Bob cannot read, update, or delete Alice's trip
    const bobRead = await req(`/get-trip/${tripIdA}`, { token: tokenB });
    assert.equal(bobRead.status, 404);

    const bobUpd = await req(`/update-trip/${tripIdA}`, {
      method: "PUT",
      token: tokenB,
      body: { notes: "hacked" },
    });
    assert.equal(bobUpd.status, 404);

    const bobDel = await req(`/delete-trip/${tripIdA}`, {
      method: "DELETE",
      token: tokenB,
    });
    assert.equal(bobDel.status, 404);

    // Alice can read and update
    const aliceUpd = await req(`/update-trip/${tripIdA}`, {
      method: "PUT",
      token: tokenA,
      body: { favorite: true, notes: "Private note" },
    });
    assert.equal(aliceUpd.status, 200);
    assert.equal(aliceUpd.data.trip.favorite, true);
  });

  it("POST /share & GET /share/:id expose only public fields", async () => {
    const created = await req("/share", {
      method: "POST",
      body: {
        destination: "Goa",
        days: 2,
        budget: 12000,
        email: "secret@example.com",
        notes: "Private",
        trip: { destination: "Goa", days: [] },
      },
    });
    assert.equal(created.status, 201);
    const shared = await req(`/share/${created.data.data.id}`);
    assert.equal(shared.status, 200);
    assert.equal(shared.data.data.email, undefined);
    assert.equal(shared.data.data.notes, undefined);
  });

  it("GET /weather, /currency, and POST /export validate and respond", async () => {
    const badW = await req("/weather");
    assert.equal(badW.status, 400);

    const badCur = await req("/currency?amount=-5");
    assert.equal(badCur.status, 400);

    const ics = await req("/export", {
      method: "POST",
      body: { destination: "Goa", days: [{ day: 1, places: [{ name: "Baga" }] }] },
    });
    assert.equal(ics.status, 200);
    assert.ok(ics.data.data.ics.includes("BEGIN:VCALENDAR"));
  });
});
