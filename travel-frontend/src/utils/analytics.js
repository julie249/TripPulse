// Analytics-ready event hooks (no third-party tracking by default)
const ACTIVITY_KEY = "trippulse-activity-feed";

export function trackEvent(name, properties = {}) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    properties,
    timestamp: new Date().toISOString(),
  };

  try {
    const existing = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || "[]");
    const next = [entry, ...existing].slice(0, 25);
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("trippulse:analytics", { detail: entry }));
  }
}

export function getActivityFeed() {
  try {
    return JSON.parse(localStorage.getItem(ACTIVITY_KEY) || "[]");
  } catch {
    return [];
  }
}
