export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1")
    ? "http://localhost:5000"
    : "https://trippulse-11nu.onrender.com");

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function apiRequest(
  path,
  {
    method = "GET",
    body,
    token,
    headers = {},
    timeoutMs = 35000,
    retries = 1,
    onSlow,
  } = {}
) {
  const url = `${API_BASE_URL}${path}`;
  let slowTimer = null;

  if (typeof onSlow === "function") {
    slowTimer = setTimeout(() => onSlow(true), 3500);
  }

  let lastError;
  try {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const res = await fetch(url, {
          method,
          signal: controller.signal,
          headers: {
            ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...headers,
          },
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });

        clearTimeout(timer);

        let data = null;
        const text = await res.text();
        if (text) {
          try {
            data = JSON.parse(text);
          } catch {
            data = { message: text };
          }
        }

        if (!res.ok) {
          const err = new Error(
            data?.message || data?.error || `Request failed (${res.status})`
          );
          err.status = res.status;
          err.data = data;
          // Do not retry 4xx client errors (except 429)
          if (res.status >= 400 && res.status < 500 && res.status !== 429) {
            throw err;
          }
          lastError = err;
        } else {
          return data;
        }
      } catch (err) {
        clearTimeout(timer);
        if (err.name === "AbortError") {
          lastError = new Error(
            "Server took too long to respond. It may still be waking up."
          );
        } else {
          lastError = err;
        }
        if (err.status >= 400 && err.status < 500 && err.status !== 429) {
          throw err;
        }
      }

      if (attempt < retries) {
        await delay(1000 * Math.pow(2, attempt));
      }
    }

    throw lastError || new Error("Unable to reach server");
  } finally {
    if (slowTimer) clearTimeout(slowTimer);
    if (typeof onSlow === "function") onSlow(false);
  }
}

export async function wakeUpServer() {
  try {
    await apiRequest("/health", { timeoutMs: 45000, retries: 1 });
    return true;
  } catch {
    return false;
  }
}
