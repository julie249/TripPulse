import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import {
  ArrowLeft,
  CalendarDays,
  Wallet,
  Download,
  Heart,
  Share2,
  Printer,
  Wind,
  Droplets,
  Backpack,
  ShieldCheck,
  Clock,
  Utensils,
  Hotel,
  Lightbulb,
  MapPin,
  RefreshCw,
  Compass,
  Sparkles,
  CalendarPlus,
  CheckSquare,
  Square,
} from "lucide-react";
import MapView from "../components/MapView";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { Badge, EmptyState, Skeleton } from "../components/ui/Feedback";
import { apiRequest } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { trackEvent } from "../utils/analytics";

const TRIP_STORAGE_KEY = "trippulse-last-trip";
const QUERY_STORAGE_KEY = "trippulse-last-query";

function readSessionJson(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Result({ isShared = false }) {
  const { state } = useLocation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, isAuthenticated } = useAuth();
  const toast = useToast();
  const pdfRef = useRef(null);

  const savedQuery = useMemo(() => state || readSessionJson(QUERY_STORAGE_KEY), [state]);
  const [trip, setTrip] = useState(null);
  const [meta, setMeta] = useState(() => ({
    destination: savedQuery?.destination || "",
    days: savedQuery?.days || 4,
    budget: savedQuery?.budget || 18000,
    currency: savedQuery?.currency || "INR",
    style: savedQuery?.style || "Balanced",
  }));
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slowNotice, setSlowNotice] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refining, setRefining] = useState(false);
  const [checkedPacking, setCheckedPacking] = useState({});
  const [customPacking, setCustomPacking] = useState(null);
  const [convertedBudget, setConvertedBudget] = useState(null);

  const loadTrip = useCallback(async () => {
    setLoading(true);
    setError("");
    setSlowNotice(false);

    if (isShared && id) {
      try {
        const res = await apiRequest(`/share/${id}`, {
          timeoutMs: 30000,
          retries: 1,
          onSlow: setSlowNotice,
        });
        const record = res?.data;
        if (!record?.trip) throw new Error("Shared trip not found.");
        setTrip(record.trip);
        setMeta({
          destination: record.destination,
          days: record.days,
          budget: record.budget,
          currency: "INR",
          style: "Shared",
        });
      } catch (err) {
        setError(err.message || "Could not load shared trip.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (id) {
      if (!token) {
        setError("Please login to view this saved trip.");
        setLoading(false);
        return;
      }
      try {
        const data = await apiRequest(`/get-trip/${id}`, {
          token,
          timeoutMs: 35000,
          retries: 1,
          onSlow: setSlowNotice,
        });
        const record = data?.trip;
        if (!record?.trip) throw new Error("Saved trip data not found.");
        setTrip(record.trip);
        setMeta({
          destination: record.destination,
          days: record.days,
          budget: record.budget,
          currency: record.currency || "INR",
          style: "Saved",
        });
      } catch (err) {
        setError(err.message || "Failed to load saved trip.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!state) {
      const cachedTrip = readSessionJson(TRIP_STORAGE_KEY);
      if (cachedTrip?.days) {
        setTrip(cachedTrip);
        setMeta((prev) => ({
          ...prev,
          destination: cachedTrip.destination || prev.destination,
        }));
        setLoading(false);
        return;
      }
    }

    if (!savedQuery?.destination) {
      setTrip(null);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest("/generate-trip", {
        method: "POST",
        body: {
          destination: savedQuery.destination,
          days: savedQuery.days || 4,
          budget: savedQuery.budget || 18000,
          travelers: savedQuery.travelers || 2,
          interests: savedQuery.interests || [],
          style: savedQuery.style || "Balanced",
        },
        timeoutMs: 60000,
        retries: 1,
        onSlow: setSlowNotice,
      });

      if (!data?.days) throw new Error("Invalid itinerary data received.");

      setTrip(data);
      setMeta({
        destination: data.destination || savedQuery.destination,
        days: savedQuery.days || data.days.length,
        budget: savedQuery.budget || 18000,
        currency: savedQuery.currency || "INR",
        style: savedQuery.style || "Balanced",
      });
      sessionStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(data));
      sessionStorage.setItem(QUERY_STORAGE_KEY, JSON.stringify(savedQuery));
      trackEvent("trip_generated", { destination: data.destination });
    } catch (err) {
      setError(err.message || "Failed to generate trip.");
    } finally {
      setLoading(false);
    }
  }, [id, isShared, state, savedQuery, token]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  useEffect(() => {
    const dest = meta.destination || trip?.destination;
    if (!dest) return;
    document.title = `${dest} Itinerary — TripPulse`;

    apiRequest(`/weather?city=${encodeURIComponent(dest)}`, { timeoutMs: 20000, retries: 1 })
      .then(setWeather)
      .catch(() => setWeather(null));

    if (meta.currency && meta.currency !== "INR") {
      apiRequest(
        `/currency?from=INR&to=${encodeURIComponent(meta.currency)}&amount=${meta.budget}`,
        { timeoutMs: 12000, retries: 0 }
      )
        .then((res) => setConvertedBudget(res?.data || null))
        .catch(() => setConvertedBudget(null));
    }
  }, [meta.destination, meta.currency, meta.budget, trip?.destination]);

  const mapPlaces = useMemo(
    () =>
      trip?.days?.flatMap((day) =>
        (day.places || []).map((p) => ({
          name: p.name,
          lat: Number(p.lat),
          lng: Number(p.lng),
        }))
      ) || [],
    [trip]
  );

  const handleRefine = async (instruction, dayNumber) => {
    if (!trip || refining) return;
    setRefining(true);
    try {
      const res = await apiRequest("/refine-trip", {
        method: "POST",
        body: { trip, instruction, dayNumber },
        timeoutMs: 55000,
      });
      if (res?.data?.days) {
        setTrip(res.data);
        sessionStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(res.data));
        toast.success(`Itinerary updated: ${instruction}`);
      }
    } catch (err) {
      toast.error(err.message || "Could not refine itinerary.");
    } finally {
      setRefining(false);
    }
  };

  const handleGenerateSmartPacking = async () => {
    try {
      const res = await apiRequest("/packing-list", {
        method: "POST",
        body: {
          destination: trip?.destination || meta.destination,
          days: meta.days,
          weatherCondition: weather?.condition || "mild",
        },
      });
      if (res?.data) {
        setCustomPacking(res.data);
        toast.success("Smart packing list generated!");
      }
    } catch {
      toast.error("Could not generate smart packing list.");
    }
  };

  const handleSaveTrip = async () => {
    if (!trip) return;
    if (!isAuthenticated) {
      toast.info("Please login first to save your trip.");
      navigate("/login", { state: { from: "/result" } });
      return;
    }

    setSaving(true);
    try {
      const data = await apiRequest("/save-trip", {
        method: "POST",
        token,
        body: {
          destination: trip.destination || meta.destination,
          days: Number(meta.days),
          budget: Number(meta.budget),
          currency: meta.currency,
          trip,
        },
      });
      toast.success("Trip saved to your account!");
      trackEvent("trip_saved", { destination: trip.destination });
      if (data?.trip?._id) {
        navigate(`/trip/${data.trip._id}`, { replace: true });
      }
    } catch (err) {
      toast.error(err.message || "Failed to save trip.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateShareLink = async () => {
    if (!trip) return;
    try {
      const res = await apiRequest("/share", {
        method: "POST",
        body: {
          destination: trip.destination || meta.destination,
          days: meta.days,
          budget: meta.budget,
          trip,
        },
      });
      const shareUrl = `${window.location.origin}/share/${res.data.id}`;
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Public share link copied to clipboard!");
    } catch {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Page URL copied!");
    }
  };

  const handleExportIcs = async () => {
    if (!trip) return;
    try {
      const res = await apiRequest("/export", {
        method: "POST",
        body: {
          destination: trip.destination || meta.destination,
          days: trip.days,
        },
      });
      const blob = new Blob([res.data.ics], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.data.filename || "itinerary.ics";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Calendar (.ics) downloaded!");
    } catch {
      toast.error("Failed to export calendar.");
    }
  };

  const handleDownloadPDF = async () => {
    if (!pdfRef.current) return;
    try {
      const canvas = await html2canvas(pdfRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
      pdf.save(`${(trip?.destination || "trip").toLowerCase()}-itinerary.pdf`);
      toast.success("PDF exported!");
    } catch {
      toast.error("Failed to export PDF.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <Card className="text-center py-10">
            <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">
              Crafting your {meta.destination || "dream"} itinerary...
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {slowNotice
                ? "Waking up the server (up to a minute on first visit)..."
                : "Curating places, local food, stays, and interactive map pins."}
            </p>
          </Card>
          <div className="grid md:grid-cols-2 gap-6">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
          <Skeleton className="h-44" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full">
          <EmptyState
            icon={Compass}
            title="Could not load itinerary"
            description={error}
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Button onClick={loadTrip}>
                  <RefreshCw className="w-4 h-4" />
                  Retry
                </Button>
                <Button variant="outline" onClick={() => navigate("/plan")}>
                  Back to Plan Trip
                </Button>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full">
          <EmptyState
            icon={Compass}
            title="No trip planned yet"
            description="Create a personalized itinerary by entering your destination, days, and budget."
            action={<Button onClick={() => navigate("/plan")}>Plan a New Trip</Button>}
          />
        </div>
      </div>
    );
  }

  const allPackingItems = customPacking
    ? Object.entries(customPacking).flatMap(([cat, list]) =>
        (list || []).map((item) => `${cat}: ${item}`)
      )
    : trip.packing || [];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] text-[var(--text-primary)] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Sticky Action Bar */}
        <div className="sticky top-16 z-[30] py-3 px-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 no-print shadow-[var(--shadow-sm)]">
          <Button variant="outline" size="sm" onClick={() => navigate("/plan")}>
            <ArrowLeft className="w-4 h-4" />
            New Plan
          </Button>

          <div className="flex flex-wrap gap-2">
            {!id && !isShared && (
              <Button variant="accent" size="sm" loading={saving} onClick={handleSaveTrip}>
                <Heart className="w-4 h-4" />
                Save
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={handleCreateShareLink}>
              <Share2 className="w-4 h-4" />
              Share Link
            </Button>
            <Button variant="secondary" size="sm" onClick={handleExportIcs}>
              <CalendarPlus className="w-4 h-4" />
              .ICS
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              Print
            </Button>
            <Button size="sm" onClick={handleDownloadPDF}>
              <Download className="w-4 h-4" />
              PDF
            </Button>
          </div>
        </div>

        {/* AI Refinement Chips */}
        {!isShared && (
          <Card padding="p-4" className="no-print">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mr-2 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                Refine with AI:
              </span>
              {[
                "Make it cheaper",
                "Add more local food spots",
                "More relaxed pace",
                "Swap Day 2 with hidden gems",
              ].map((cmd) => (
                <Button
                  key={cmd}
                  size="sm"
                  variant="secondary"
                  loading={refining}
                  onClick={() => handleRefine(cmd)}
                >
                  {cmd}
                </Button>
              ))}
            </div>
          </Card>
        )}

        <div ref={pdfRef} className="space-y-8">
          <Card>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <Badge tone="primary" className="mb-3">
                  {isShared ? "Shared Itinerary" : `${meta.style} Itinerary`}
                </Badge>
                <h1 className="font-display text-3xl sm:text-5xl font-extrabold mb-3">
                  {trip.destination || meta.destination}
                </h1>
                <div className="flex flex-wrap gap-4 text-sm text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4 text-[var(--color-primary)]" />
                    {meta.days} Days
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-[var(--color-accent)]" />
                    ₹{Number(meta.budget).toLocaleString("en-IN")}
                    {convertedBudget && ` (≈ ${convertedBudget.converted} ${convertedBudget.to})`}
                  </span>
                  {trip.best_time_to_visit && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[var(--color-secondary)]" />
                      Best time: {trip.best_time_to_visit}
                    </span>
                  )}
                </div>
              </div>

              {weather && (
                <div className="rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] p-4 min-w-[210px]">
                  <p className="text-xs font-semibold text-[var(--text-muted)] uppercase">
                    Live Weather
                  </p>
                  <p className="text-3xl font-extrabold my-1">
                    {Math.round(weather.temperature)}°C
                  </p>
                  <p className="text-xs capitalize text-[var(--text-secondary)] mb-2">
                    {weather.condition}
                  </p>
                  <div className="flex gap-3 text-xs text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Droplets className="w-3.5 h-3.5" />
                      {weather.humidity}%
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wind className="w-3.5 h-3.5" />
                      {weather.wind_speed} m/s
                    </span>
                  </div>
                </div>
              )}
            </div>
          </Card>

          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5">
              <h2 className="font-display text-xl font-bold mb-4 flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[var(--color-accent)]" />
                Budget Breakdown
              </h2>
              <div className="space-y-3 text-sm">
                {[
                  { label: "Stay", value: trip.budget_breakdown?.stay },
                  { label: "Food", value: trip.budget_breakdown?.food },
                  { label: "Local Travel", value: trip.budget_breakdown?.travel },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-surface-muted)]"
                  >
                    <span className="text-[var(--text-secondary)] font-medium">
                      {row.label}
                    </span>
                    <span className="font-bold">
                      {row.value || "Included in budget"}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="lg:col-span-7" padding="p-4">
              <h2 className="font-display text-xl font-bold mb-3 px-2 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[var(--color-primary)]" />
                Interactive Route Map
              </h2>
              <MapView places={mapPlaces} />
            </Card>
          </div>

          <section aria-label="Day-by-day itinerary" className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Day-by-Day Timeline</h2>
            <div className="grid gap-5">
              {(trip.days || []).map((dayObj, idx) => {
                const dayNum = dayObj.day || idx + 1;
                return (
                  <Card key={dayNum}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[var(--border-subtle)]">
                      <div className="flex items-center gap-3">
                        <h3 className="font-display text-xl font-bold text-[var(--color-primary)]">
                          Day {dayNum}
                        </h3>
                        {weather && (
                          <Badge tone="neutral">
                            {Math.round(weather.temperature)}°C
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {dayObj.hotel && (
                          <Badge tone="neutral">
                            <Hotel className="w-3.5 h-3.5" />
                            {dayObj.hotel}
                          </Badge>
                        )}
                        {!isShared && (
                          <Button
                            size="sm"
                            variant="ghost"
                            loading={refining}
                            onClick={() =>
                              handleRefine(`Regenerate Day ${dayNum} with fresh activities`, dayNum)
                            }
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Regenerate Day
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-5 text-sm">
                      <div>
                        <h4 className="font-semibold text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[var(--color-primary)]" />
                          Places to Visit
                        </h4>
                        <ul className="space-y-1.5 list-disc list-inside">
                          {(dayObj.places || []).map((p, i) => (
                            <li key={i}>{p.name}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-semibold text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
                          <Utensils className="w-4 h-4 text-[var(--color-accent)]" />
                          Local Food
                        </h4>
                        <ul className="space-y-1.5 list-disc list-inside">
                          {(dayObj.food || []).map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-semibold text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
                          <Lightbulb className="w-4 h-4 text-[var(--color-secondary)]" />
                          Day Tips
                        </h4>
                        <p className="text-[var(--text-secondary)] leading-relaxed">
                          {dayObj.tips || "Start early to beat crowds."}
                        </p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-lg font-bold flex items-center gap-2">
                  <Backpack className="w-5 h-5 text-[var(--color-primary)]" />
                  Packing Checklist
                </h2>
                {!isShared && (
                  <Button size="sm" variant="outline" onClick={handleGenerateSmartPacking}>
                    Smart List
                  </Button>
                )}
              </div>
              <div className="space-y-2">
                {allPackingItems.map((item, idx) => {
                  const checked = Boolean(checkedPacking[item]);
                  return (
                    <button
                      key={`${item}-${idx}`}
                      type="button"
                      onClick={() =>
                        setCheckedPacking((p) => ({ ...p, [item]: !p[item] }))
                      }
                      className="w-full flex items-center gap-2.5 text-left text-sm p-2 rounded-lg hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[var(--color-success)] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                      )}
                      <span className={checked ? "line-through text-[var(--text-muted)]" : ""}>
                        {item}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>

            {trip.safety_tips?.length > 0 && (
              <Card>
                <h2 className="font-display text-lg font-bold mb-4 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[var(--color-success)]" />
                  Safety &amp; Document Reminders
                </h2>
                <ul className="space-y-2 text-sm text-[var(--text-secondary)] list-disc list-inside">
                  {trip.safety_tips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                  <li>Keep digital + physical copies of ID/Passport &amp; bookings.</li>
                </ul>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
