import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, CalendarDays, Wallet, Users, Sparkles } from "lucide-react";
import Button from "./ui/Button";
import { Input } from "./ui/Input";

const INTEREST_OPTIONS = [
  "Beaches",
  "Heritage",
  "Food & Cafes",
  "Adventure",
  "Nature",
  "Shopping",
];

export default function TripForm({ form, setForm }) {
  const navigate = useNavigate();
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.destination.trim()) {
      next.destination = "Please enter a destination (e.g., Goa, Jaipur).";
    }
    const daysNum = Number(form.days);
    if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 30) {
      next.days = "Trip duration must be between 1 and 30 days.";
    }
    const budgetNum = Number(form.budget);
    if (!Number.isFinite(budgetNum) || budgetNum < 500) {
      next.budget = "Budget must be at least ₹500.";
    }
    const travelersNum = Number(form.travelers);
    if (!Number.isFinite(travelersNum) || travelersNum < 1 || travelersNum > 20) {
      next.travelers = "Travelers must be between 1 and 20.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const toggleInterest = (tag) => {
    const current = form.interests || [];
    const next = current.includes(tag)
      ? current.filter((item) => item !== tag)
      : [...current, tag];
    setForm((prev) => ({ ...prev, interests: next }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const payload = {
      destination: form.destination.trim(),
      days: Number(form.days),
      budget: Number(form.budget),
      travelers: Number(form.travelers) || 1,
      interests: form.interests || [],
    };
    sessionStorage.setItem("trippulse-last-query", JSON.stringify(payload));
    navigate("/result", { state: payload });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <Input
        label="Destination"
        name="destination"
        type="text"
        icon={MapPin}
        placeholder="e.g., Goa, Manali, Kyoto"
        value={form.destination}
        onChange={(e) => {
          setForm((prev) => ({ ...prev, destination: e.target.value }));
          if (errors.destination) setErrors((p) => ({ ...p, destination: "" }));
        }}
        error={errors.destination}
        required
      />

      <div className="grid sm:grid-cols-2 gap-4">
        <Input
          label="Number of Days"
          name="days"
          type="number"
          min={1}
          max={30}
          icon={CalendarDays}
          placeholder="3"
          value={form.days}
          onChange={(e) => {
            setForm((prev) => ({ ...prev, days: e.target.value }));
            if (errors.days) setErrors((p) => ({ ...p, days: "" }));
          }}
          error={errors.days}
          required
        />

        <Input
          label="Travelers"
          name="travelers"
          type="number"
          min={1}
          max={20}
          icon={Users}
          placeholder="2"
          value={form.travelers}
          onChange={(e) => {
            setForm((prev) => ({ ...prev, travelers: e.target.value }));
            if (errors.travelers) setErrors((p) => ({ ...p, travelers: "" }));
          }}
          error={errors.travelers}
        />
      </div>

      <Input
        label="Total Budget (₹)"
        name="budget"
        type="number"
        min={500}
        step={500}
        icon={Wallet}
        placeholder="15000"
        value={form.budget}
        onChange={(e) => {
          setForm((prev) => ({ ...prev, budget: e.target.value }));
          if (errors.budget) setErrors((p) => ({ ...p, budget: "" }));
        }}
        error={errors.budget}
        required
      />

      <div>
        <span className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
          Interests (optional)
        </span>
        <div className="flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((tag) => {
            const active = (form.interests || []).includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleInterest(tag)}
                aria-pressed={active}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]"
                    : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--color-primary)]"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        loading={submitting}
        className="w-full"
      >
        <Sparkles className="w-4 h-4" />
        Generate AI Itinerary
      </Button>
    </form>
  );
}
