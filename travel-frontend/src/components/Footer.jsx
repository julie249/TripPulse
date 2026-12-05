import React from "react";
import { Link } from "react-router-dom";
import { Plane } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] pb-20 md:pb-0 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)]">
              <Plane className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-xl text-[var(--text-primary)]">
              TripPulse
            </span>
          </div>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            Editorial AI travel planning with realistic itineraries, interactive
            maps, live weather, and offline-ready saved trips.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] mb-3">
            Discover
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/explore" className="hover:text-[var(--color-primary)]">
                Explore Destinations
              </Link>
            </li>
            <li>
              <Link to="/plan" className="hover:text-[var(--color-primary)]">
                AI Trip Builder
              </Link>
            </li>
            <li>
              <Link to="/compare" className="hover:text-[var(--color-primary)]">
                Compare Destinations
              </Link>
            </li>
            <li>
              <Link to="/chat" className="hover:text-[var(--color-primary)]">
                AI Travel Assistant
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] mb-3">
            Account
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/saved" className="hover:text-[var(--color-primary)]">
                Saved Trips
              </Link>
            </li>
            <li>
              <Link to="/profile" className="hover:text-[var(--color-primary)]">
                Profile & Preferences
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-[var(--color-primary)]">
                Login
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-[var(--color-primary)]">
                Create Account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] mb-3">
            Company
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/about" className="hover:text-[var(--color-primary)]">
                About TripPulse
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-[var(--color-primary)]">
                Contact & FAQ
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-[var(--color-primary)]">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-[var(--color-primary)]">
                Terms of Service
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] py-5 px-4 text-center text-xs text-[var(--text-muted)]">
        © {new Date().getFullYear()} TripPulse. Crafted for thoughtful travelers.
      </div>
    </footer>
  );
}
