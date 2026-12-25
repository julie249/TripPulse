import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  MapPin,
  CalendarDays,
  Wallet,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Shuffle,
} from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { Select } from "../components/ui/Input";
import { Combobox, DateRangePicker, Progress, Slider } from "../components/ui/Controls";
import { Badge } from "../components/ui/Feedback";
import { FALLBACK_DESTINATIONS } from "../data/destinationsFallback";
import { trackEvent } from "../utils/analytics";

const DRAFT_KEY = "trippulse-plan-draft";

const STYLES = [
  { id: "Balanced", label: "Balanced", budgetHint: 18000 },
  { id: "Backpacker", label: "Backpacker", budgetHint: 8000 },
  { id: "Luxury", label: "Luxury", budgetHint: 65000 },
  { id: "Family", label: "Family", budgetHint: 30000 },
  { id: "Romantic", label: "Romantic", budgetHint: 35000 },
  { id: "Adventure", label: "Adventure", budgetHint: 22000 },
];

const INTERESTS = [
  "Beaches",
  "Heritage",
  "Food & Cafes",
  "Adventure",
  "Nature",
  "Nightlife",
  "Shopping",
  "Wellness",
];

const CURRENCIES = [
  { code: "INR", symbol: "₹" },
  { code: "USD", symbol: "$" },
  { code: "EUR", symbol: "€" },
  { code: "GBP", symbol: "£" },
];

export default function PlanTrip() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      return {
        destination: state?.destination || draft?.destination || "",
        style: state?.style || draft?.style || "Balanced",
        startDate: draft?.startDate || "",
        endDate: draft?.endDate || "",
        days: state?.days ?? draft?.days ?? 4,
        travelers: state?.travelers ?? draft?.travelers ?? 2,
        budget: state?.budget ?? draft?.budget ?? 18000,
        currency: draft?.currency || "INR",
        interests: state?.interests || draft?.interests || [],
      };
    } catch {
      return {
        destination: state?.destination || "",
        style: "Balanced",
        startDate: "",
        endDate: "",
        days: state?.days ?? 4,
        travelers: 2,
        budget: state?.budget ?? 18000,
        currency: "INR",
        interests: state?.interests || [],
      };
    }
  });

  useEffect(() => {
    document.title = "Plan Your Trip — TripPulse";
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {
      // ignore
    }
  }, [form]);

  // Auto-calculate days when startDate & endDate are set
  useEffect(() => {
    if (form.startDate && form.endDate) {
      const diff =
        Math.round(
          (new Date(form.endDate) - new Date(form.startDate)) /
            (1000 * 60 * 60 * 24)
        ) + 1;
      if (diff >= 1 && diff <= 30) {
        setForm((p) => ({ ...p, days: diff }));
      }
    }
  }, [form.startDate, form.endDate]);

  const currencySymbol =
    CURRENCIES.find((c) => c.code === form.currency)?.symbol || "₹";

  const validateStep = (targetStep) => {
    const next = {};
    if (targetStep === 1 && !form.destination.trim()) {
      next.destination = "Please select or type a destination.";
    }
    if (targetStep === 2) {
      if (form.days < 1 || form.days > 30) {
        next.days = "Trip length must be 1–30 days.";
      }
      if (form.travelers < 1 || form.travelers > 20) {
        next.travelers = "Travelers must be 1–20.";
      }
    }
    if (targetStep === 3 && form.budget < 500) {
      next.budget = "Budget must be at least 500.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const nextStep = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const toggleInterest = (tag) => {
    setForm((p) => ({
      ...p,
      interests: p.interests.includes(tag)
        ? p.interests.filter((x) => x !== tag)
        : [...p.interests, tag],
    }));
  };

  const handleSurprise = () => {
    const pick =
      FALLBACK_DESTINATIONS[
        Math.floor(Math.random() * FALLBACK_DESTINATIONS.length)
      ];
    setForm((p) => ({
      ...p,
      destination: pick.name,
      budget: pick.avgCost,
      interests: pick.tags || [],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;
    setSubmitting(true);
    const payload = {
      ...form,
      destination: form.destination.trim(),
      days: Number(form.days),
      budget: Number(form.budget),
      travelers: Number(form.travelers),
    };
    sessionStorage.setItem("trippulse-last-query", JSON.stringify(payload));
    trackEvent("trip_plan_submitted", {
      destination: payload.destination,
      days: payload.days,
      style: payload.style,
    });
    navigate("/result", { state: payload });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <Badge tone="primary" className="mb-2">
            Step {step} of 4
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold mb-2">
            Craft Your Itinerary
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Your progress is autosaved automatically.
          </p>
        </div>

        <Progress value={step} max={4} label={`Wizard Progress`} />

        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">
            {step === 1 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-[var(--color-primary)]" />
                    Where &amp; How Do You Want to Travel?
                  </h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleSurprise}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Surprise Me
                  </Button>
                </div>

                <Combobox
                  label="Destination"
                  options={FALLBACK_DESTINATIONS.map((d) => d.name)}
                  value={form.destination}
                  onChange={(val) => {
                    setForm((p) => ({ ...p, destination: val }));
                    if (errors.destination) setErrors((e) => ({ ...e, destination: "" }));
                  }}
                  placeholder="Type a city or country (e.g., Goa, Kyoto, Paris)"
                  error={errors.destination}
                />

                <div>
                  <span className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                    Travel Style Preset
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {STYLES.map((st) => {
                      const active = form.style === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              style: st.id,
                              budget: st.budgetHint,
                            }))
                          }
                          aria-pressed={active}
                          className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                            active
                              ? "bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]"
                              : "bg-[var(--bg-surface-muted)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--color-primary)]"
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <h2 className="font-display text-xl font-bold flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-[var(--color-primary)]" />
                  Dates &amp; Travelers
                </h2>

                <DateRangePicker
                  startDate={form.startDate}
                  endDate={form.endDate}
                  onStartChange={(val) => setForm((p) => ({ ...p, startDate: val }))}
                  onEndChange={(val) => setForm((p) => ({ ...p, endDate: val }))}
                />

                <Slider
                  label="Trip Duration (Days)"
                  min={1}
                  max={21}
                  value={form.days}
                  formatValue={(v) => `${v} ${v === 1 ? "day" : "days"}`}
                  onChange={(val) => setForm((p) => ({ ...p, days: val }))}
                />

                <Slider
                  label="Number of Travelers"
                  min={1}
                  max={12}
                  value={form.travelers}
                  formatValue={(v) => `${v} ${v === 1 ? "traveler" : "travelers"}`}
                  onChange={(val) => setForm((p) => ({ ...p, travelers: val }))}
                />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <h2 className="font-display text-xl font-bold flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-[var(--color-accent)]" />
                  Budget &amp; Currency
                </h2>

                <Select
                  label="Display Currency"
                  value={form.currency}
                  onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </Select>

                <Slider
                  label="Total Trip Budget"
                  min={3000}
                  max={200000}
                  step={1000}
                  value={form.budget}
                  formatValue={(v) => `${currencySymbol}${v.toLocaleString("en-IN")}`}
                  onChange={(val) => setForm((p) => ({ ...p, budget: val }))}
                />
                {errors.budget && (
                  <p role="alert" className="text-xs text-[var(--color-danger)]">
                    {errors.budget}
                  </p>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="space-y-6">
                <h2 className="font-display text-xl font-bold flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[var(--color-primary)]" />
                  Interests &amp; Final Review
                </h2>

                <div>
                  <span className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                    Pick your vibe (optional)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {INTERESTS.map((tag) => {
                      const active = form.interests.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleInterest(tag)}
                          aria-pressed={active}
                          className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold border cursor-pointer ${
                            active
                              ? "bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]"
                              : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] p-5 grid sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-[var(--text-muted)] block">Destination</span>
                    <strong>{form.destination}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--text-muted)] block">Style</span>
                    <strong>{form.style}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--text-muted)] block">Duration &amp; Group</span>
                    <strong>
                      {form.days} days • {form.travelers} travelers
                    </strong>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--text-muted)] block">Budget</span>
                    <strong>
                      {currencySymbol}
                      {Number(form.budget).toLocaleString("en-IN")} ({form.currency})
                    </strong>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
              <Button
                type="button"
                variant="outline"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>

              {step < 4 ? (
                <Button key="wizard-next" type="button" onClick={nextStep}>
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  key="wizard-submit"
                  type="submit"
                  variant="accent"
                  size="lg"
                  loading={submitting}
                >
                  <Check className="w-4 h-4" />
                  Generate AI Itinerary
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
