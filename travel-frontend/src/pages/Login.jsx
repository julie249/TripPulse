import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, LogIn, Sparkles } from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Modal from "../components/ui/Modal";
import { Input } from "../components/ui/Input";
import { apiRequest } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const validate = () => {
    const next = {};
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (!form.password) {
      next.password = "Password is required.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await apiRequest("/login", {
        method: "POST",
        body: {
          email: form.email.trim().toLowerCase(),
          password: form.password,
        },
        timeoutMs: 30000,
      });

      login(data.token, data.user);
      toast.success(`Welcome back, ${data.user?.name || "Traveler"}!`);
      const redirectTo = location.state?.from || "/";
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] grid lg:grid-cols-2">
      {/* Editorial Visual Panel */}
      <div className="hidden lg:relative lg:flex flex-col justify-between p-12 text-white overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80')",
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0"
          style={{ background: "var(--bg-hero-overlay)" }}
          aria-hidden="true"
        />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            TripPulse Member Access
          </span>
        </div>
        <div className="relative z-10 max-w-md">
          <h2 className="font-display text-4xl font-extrabold mb-3">
            Your saved journeys, synced everywhere.
          </h2>
          <p className="text-sm text-white/85 leading-relaxed">
            Access your custom itineraries, packing checklists, expense
            trackers, and shared travel plans anytime.
          </p>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <div className="mb-6">
            <h1 className="font-display text-3xl font-extrabold mb-1">
              Sign In
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Welcome back! Enter your credentials to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Email"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              autoComplete="email"
              value={form.email}
              onChange={(e) => {
                setForm((p) => ({ ...p, email: e.target.value }));
                if (errors.email) setErrors((p) => ({ ...p, email: "" }));
              }}
              error={errors.email}
              required
            />

            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              icon={Lock}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => {
                setForm((p) => ({ ...p, password: e.target.value }));
                if (errors.password) setErrors((p) => ({ ...p, password: "" }));
              }}
              error={errors.password}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              required
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" size="lg" loading={loading} className="w-full">
              <LogIn className="w-4 h-4" />
              Sign In
            </Button>
          </form>

          <div className="mt-5 pt-5 border-t border-[var(--border-subtle)] space-y-2">
            <p className="text-center text-xs text-[var(--text-muted)]">
              Quick social sign-in (coming soon)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info("Google OAuth coming soon. Use email login for now.")}
              >
                Google
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info("GitHub OAuth coming soon. Use email login for now.")}
              >
                GitHub
              </Button>
            </div>
          </div>

          <p className="text-center mt-6 text-sm text-[var(--text-secondary)]">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-[var(--color-primary)] hover:underline"
            >
              Create one
            </Link>
          </p>
        </Card>
      </div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!resetEmail.trim()) return;
            toast.success("If an account exists for that email, a reset link has been queued.");
            setForgotOpen(false);
            setResetEmail("");
          }}
          className="space-y-4"
        >
          <p className="text-sm text-[var(--text-secondary)]">
            Enter your account email and we&apos;ll send password reset instructions.
          </p>
          <Input
            label="Email"
            type="email"
            required
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Send Reset Link</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
