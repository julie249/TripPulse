import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { apiRequest } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const GSI_SCRIPT_ID = "google-identity-services";

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const existing = document.getElementById(GSI_SCRIPT_ID);
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Sign-In")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = GSI_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Sign-In SDK"));
    document.head.appendChild(script);
  });
}

export default function GoogleSignInButton({ mode = "signin" }) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const btnRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [sdkError, setSdkError] = useState("");
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!clientId) return;
    let active = true;

    loadGoogleScript()
      .then(() => {
        if (!active || !btnRef.current || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: "popup",
          cancel_on_tap_outside: true,
          callback: async (response) => {
            if (!response?.credential) {
              toast.error("Google sign-in was cancelled or returned no credential.");
              return;
            }
            setLoading(true);
            try {
              const data = await apiRequest("/auth/google", {
                method: "POST",
                body: { credential: response.credential },
                timeoutMs: 30000,
              });
              login(data.token, data.user);
              toast.success(`Welcome, ${data.user?.name || "Traveler"}!`);
              navigate(location.state?.from || "/", { replace: true });
            } catch (err) {
              toast.error(err.message || "Google sign-in failed.");
            } finally {
              if (active) setLoading(false);
            }
          },
        });

        btnRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(btnRef.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text: mode === "signup" ? "signup_with" : "continue_with",
          width: Math.min(340, btnRef.current.parentElement?.offsetWidth || 320),
        });
      })
      .catch((err) => {
        if (active) setSdkError(err.message || "Google Sign-In unavailable");
      });

    return () => {
      active = false;
    };
  }, [clientId, mode, login, toast, navigate, location.state]);

  if (!clientId) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 py-2.5 text-center text-xs text-[var(--text-muted)]">
        Google Sign-In requires <code>VITE_GOOGLE_CLIENT_ID</code> (frontend) and{" "}
        <code>GOOGLE_CLIENT_ID</code> (backend).
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center gap-2">
      {loading ? (
        <div className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-sm font-medium text-[var(--text-secondary)]">
          <Loader2 className="w-4 h-4 animate-spin" />
          Signing in with Google...
        </div>
      ) : (
        <div ref={btnRef} className="min-h-[44px] flex justify-center w-full" />
      )}
      {sdkError && (
        <p role="alert" className="text-xs text-[var(--color-danger)]">
          {sdkError}
        </p>
      )}
    </div>
  );
}
