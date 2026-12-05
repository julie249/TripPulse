import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  Plane,
  User,
  Compass,
  LogOut,
  LogIn,
  Moon,
  Sun,
  Monitor,
  Globe,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useI18n } from "../context/I18nContext";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { theme, cycleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();

  const navLinks = [
    { to: "/", label: t("nav.home", "Home") },
    { to: "/explore", label: t("nav.explore", "Explore") },
    { to: "/plan", label: t("nav.plan", "Plan") },
    { to: "/compare", label: t("nav.compare", "Compare") },
    { to: "/saved", label: t("nav.saved", "Saved") },
    { to: "/chat", label: t("nav.chat", "AI Chat") },
  ];

  const handleLogout = () => {
    logout();
    setOpen(false);
    toast.info("Logged out successfully");
    navigate("/login");
  };

  const themeIcon =
    theme === "light" ? (
      <Sun className="w-4 h-4" />
    ) : theme === "dark" ? (
      <Moon className="w-4 h-4" />
    ) : (
      <Monitor className="w-4 h-4" />
    );

  const themeLabel =
    theme === "light" ? "Light" : theme === "dark" ? "Dark" : "System";

  return (
    <header className="sticky top-0 z-[40] border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label="TripPulse Home">
          <div className="p-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] shadow-[var(--shadow-sm)]">
            <Plane className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg sm:text-xl font-extrabold text-[var(--text-primary)] block">
              TripPulse
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              Travel Magazine & AI
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            aria-label="Toggle language"
            className="min-h-[44px] px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 text-xs font-bold uppercase cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang}
          </button>

          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Theme: ${themeLabel}. Click to switch theme.`}
            title={`Theme: ${themeLabel}`}
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            {themeIcon}
            <span>{themeLabel}</span>
          </button>

          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="min-h-[44px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] inline-flex items-center gap-2 text-sm font-medium"
              >
                <User className="w-4 h-4 text-[var(--color-primary)]" />
                <span className="max-w-[96px] truncate">{user?.name || "Profile"}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-[var(--color-danger-soft)] text-[var(--color-danger)] hover:bg-[var(--color-danger)] hover:text-white inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="min-h-[44px] px-3.5 rounded-xl border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] inline-flex items-center gap-1.5 text-sm font-semibold"
            >
              <LogIn className="w-4 h-4" />
              <span>{t("nav.login", "Login")}</span>
            </Link>
          )}

          <Link
            to="/plan"
            className="min-h-[44px] px-4 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] inline-flex items-center gap-1.5 text-sm font-semibold shadow-[var(--shadow-sm)]"
          >
            <Compass className="w-4 h-4" />
            <span>{t("nav.start", "Start Trip")}</span>
          </Link>
        </div>

        <div className="flex lg:hidden items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            aria-label="Toggle language"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs font-bold uppercase cursor-pointer"
          >
            {lang}
          </button>
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Theme: ${themeLabel}`}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
          >
            {themeIcon}
          </button>
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 space-y-2 shadow-[var(--shadow-lg)]">
          <nav aria-label="Mobile menu" className="grid grid-cols-2 gap-2">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `min-h-[44px] px-3.5 rounded-xl flex items-center text-sm font-medium ${
                    isActive
                      ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold"
                      : "text-[var(--text-secondary)] bg-[var(--bg-surface-muted)]"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/about"
              onClick={() => setOpen(false)}
              className="min-h-[44px] px-3.5 rounded-xl flex items-center text-sm font-medium text-[var(--text-secondary)] bg-[var(--bg-surface-muted)]"
            >
              About
            </NavLink>
            <NavLink
              to="/contact"
              onClick={() => setOpen(false)}
              className="min-h-[44px] px-3.5 rounded-xl flex items-center text-sm font-medium text-[var(--text-secondary)] bg-[var(--bg-surface-muted)]"
            >
              Contact & FAQ
            </NavLink>
          </nav>

          <div className="pt-2 border-t border-[var(--border-subtle)] flex gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setOpen(false)}
                  className="flex-1 min-h-[44px] px-4 rounded-xl border border-[var(--border-subtle)] flex items-center justify-center gap-2 text-sm font-semibold"
                >
                  <User className="w-4 h-4 text-[var(--color-primary)]" />
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--color-danger)] text-white flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center gap-2 text-sm font-semibold"
              >
                <LogIn className="w-4 h-4" />
                Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
