import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  MapPin,
  CloudSun,
  Compass,
  ArrowRight,
  Search,
  Wind,
  Droplets,
  Shuffle,
  Star,
  CalendarDays,
  Wallet,
  Heart,
} from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { Badge, Spinner } from "../components/ui/Feedback";
import { AnimatedCounter, PageReveal } from "../components/ui/Motion";
import { apiRequest } from "../config/api";
import { useI18n } from "../context/I18nContext";
import { useToast } from "../context/ToastContext";
import { FALLBACK_DESTINATIONS, getWishlist, toggleWishlistItem } from "../data/destinationsFallback";

const ROTATING_HEADLINES = [
  "Curated journeys, crafted in seconds.",
  "Editorial itineraries tailored to your budget.",
  "Discover hidden gems with live weather & maps.",
];

const FEATURED_ITINERARIES = [
  {
    title: "4 Days in Coastal Goa",
    subtitle: "Beaches, Latin quarters & sunset seafood",
    destination: "Goa",
    days: 4,
    budget: 15000,
    style: "Relaxed",
  },
  {
    title: "3 Days in Royal Jaipur",
    subtitle: "Hilltop forts, bazaars & courtyard dining",
    destination: "Jaipur",
    days: 3,
    budget: 12000,
    style: "Heritage",
  },
  {
    title: "5 Days in Kyoto & Arashiyama",
    subtitle: "Shrines, bamboo groves & kaiseki alleys",
    destination: "Kyoto",
    days: 5,
    budget: 85000,
    style: "Cultural",
  },
];

const TESTIMONIALS = [
  {
    name: "Ananya Sharma",
    trip: "Goa • 4 Days",
    quote:
      "TripPulse planned our entire girls' trip in under 15 seconds—with realistic food spots and a budget split that actually matched.",
  },
  {
    name: "Rohan Mehta",
    trip: "Manali • 5 Days",
    quote:
      "Having the interactive route map and packing checklist in one place saved us hours of juggling tabs.",
  },
  {
    name: "Elena Rossi",
    trip: "Kyoto • 5 Days",
    quote:
      "The day-by-day pacing felt like a curated travel magazine rather than a generic checklist.",
  },
];

export default function Landing() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const toast = useToast();

  const [headlineIdx, setHeadlineIdx] = useState(0);
  const [heroSearch, setHeroSearch] = useState("");
  const [destinations, setDestinations] = useState(FALLBACK_DESTINATIONS);
  const [wishlist, setWishlist] = useState(getWishlist);

  const [weatherCity, setWeatherCity] = useState("Goa");
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [newsletterEmail, setNewsletterEmail] = useState("");

  useEffect(() => {
    document.title = "TripPulse — Editorial AI Travel Planner";
    const timer = setInterval(() => {
      setHeadlineIdx((i) => (i + 1) % ROTATING_HEADLINES.length);
    }, 3600);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    apiRequest("/destinations", { timeoutMs: 12000, retries: 0 })
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          setDestinations(res.data);
          localStorage.setItem("trippulse-destinations-cache", JSON.stringify(res.data));
        }
      })
      .catch(() => {
        try {
          const cached = JSON.parse(localStorage.getItem("trippulse-destinations-cache") || "null");
          if (Array.isArray(cached) && cached.length > 0) setDestinations(cached);
        } catch {
          // keep fallback
        }
      });
  }, []);

  const fetchWeather = async (city) => {
    const clean = (city || "").trim();
    if (!clean) return;
    setWeatherLoading(true);
    try {
      const data = await apiRequest(`/weather?city=${encodeURIComponent(clean)}`, {
        timeoutMs: 20000,
        retries: 1,
      });
      setWeather(data);
    } catch {
      setWeather(null);
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather("Goa");
  }, []);

  const handleSurpriseMe = () => {
    const pick = destinations[Math.floor(Math.random() * destinations.length)];
    navigate("/result", {
      state: {
        destination: pick.name,
        days: 4,
        budget: pick.avgCost || 18000,
        travelers: 2,
        interests: pick.tags || [],
      },
    });
  };

  const handleHeroSubmit = (e) => {
    e.preventDefault();
    navigate("/plan", {
      state: heroSearch.trim() ? { destination: heroSearch.trim() } : undefined,
    });
  };

  return (
    <div className="bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Editorial Full-Bleed Hero */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)]">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1800&q=80')",
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0"
          style={{ background: "var(--bg-hero-overlay)" }}
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-3xl text-white">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold tracking-widest uppercase mb-6">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Issue 04 • AI Travel Magazine
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] mb-5 min-h-[3.3em] sm:min-h-[2.2em]">
              <AnimatePresence mode="wait">
                <motion.span
                  key={headlineIdx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className="block"
                >
                  {ROTATING_HEADLINES[headlineIdx]}
                </motion.span>
              </AnimatePresence>
            </h1>

            <p className="text-base sm:text-lg text-white/90 max-w-2xl mb-8 leading-relaxed">
              From hidden coastal cafes to alpine passes—get day-wise itineraries,
              interactive OpenStreetMap routes, budget analytics, and live weather.
            </p>

            {/* Destination Search Bar */}
            <form
              onSubmit={handleHeroSubmit}
              className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-[var(--bg-glass)] backdrop-blur-xl border border-white/25 shadow-[var(--shadow-lg)] max-w-2xl mb-6"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3">
                <MapPin className="w-5 h-5 text-[var(--color-primary)] shrink-0" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Where do you want to go? (e.g., Goa, Kyoto, Paris)"
                  aria-label="Search destination"
                  className="w-full min-h-[44px] bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-sm sm:text-base focus:outline-none"
                />
              </div>
              <Button type="submit" size="lg">
                <Compass className="w-4 h-4" />
                {t("hero.cta", "Craft My Itinerary")}
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="accent"
                size="md"
                onClick={handleSurpriseMe}
              >
                <Shuffle className="w-4 h-4" />
                {t("hero.surprise", "Surprise Me")}
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate("/explore")}
                className="!bg-white/15 !text-white !border-white/30 hover:!bg-white/25"
              >
                Browse 20+ Destinations
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Weather Strip */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CloudSun className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-sm font-bold">Live Weather Pulse</span>
            {weatherLoading ? (
              <Spinner size="sm" />
            ) : weather ? (
              <span className="text-sm text-[var(--text-secondary)]">
                <strong>{weather.city}</strong>: {Math.round(weather.temperature)}°C,{" "}
                <span className="capitalize">{weather.condition}</span> •{" "}
                <span className="inline-flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5" /> {weather.humidity}%
                </span>{" "}
                •{" "}
                <span className="inline-flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5" /> {weather.wind_speed} m/s
                </span>
              </span>
            ) : (
              <span className="text-xs text-[var(--text-muted)]">
                Search any city to check live conditions
              </span>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchWeather(weatherCity);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={weatherCity}
              onChange={(e) => setWeatherCity(e.target.value)}
              placeholder="City..."
              aria-label="Check weather for city"
              className="w-36 sm:w-48 min-h-[38px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
            <Button type="submit" size="sm" loading={weatherLoading}>
              <Search className="w-3.5 h-3.5" />
              Check
            </Button>
          </form>
        </div>
      </section>

      {/* Stats Counter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Curated Destinations", value: 21, suffix: "+" },
            { label: "Itineraries Crafted", value: 14200, suffix: "+" },
            { label: "Avg. Planning Time", value: 12, suffix: "s" },
            { label: "Traveler Rating", value: 98, suffix: "%" },
          ].map((stat) => (
            <Card key={stat.label} className="text-center py-6">
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-primary)] mb-1">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </p>
              <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
                {stat.label}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Trending Destinations Carousel / Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <PageReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <Badge tone="accent" className="mb-2">
                Trending Now
              </Badge>
              <h2 className="font-display text-3xl sm:text-4xl font-bold">
                Editorial Destination Picks
              </h2>
            </div>
            <Button variant="outline" onClick={() => navigate("/explore")}>
              Explore All
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory">
            {destinations.slice(0, 8).map((dest) => {
              const wished = wishlist.includes(dest.id);
              return (
                <Card
                  key={dest.id}
                  padding="p-0"
                  className="min-w-[270px] sm:min-w-[300px] snap-start overflow-hidden flex flex-col group"
                >
                  <div className="relative h-48 overflow-hidden bg-[var(--bg-surface-muted)]">
                    <img
                      src={dest.image}
                      alt={`${dest.name}, ${dest.country}`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <button
                      type="button"
                      onClick={() => setWishlist(toggleWishlistItem(dest.id))}
                      aria-label={wished ? `Remove ${dest.name} from wishlist` : `Save ${dest.name} to wishlist`}
                      className="absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center cursor-pointer hover:bg-black/65"
                    >
                      <Heart className={`w-4 h-4 ${wished ? "fill-rose-500 text-rose-500" : ""}`} />
                    </button>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1">
                        <span>{dest.country}</span>
                        <span>{dest.bestMonths}</span>
                      </div>
                      <h3 className="font-display text-xl font-bold mb-1.5">
                        {dest.name}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                        {dest.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
                      <span className="text-sm font-bold text-[var(--color-primary)]">
                        ~₹{Number(dest.avgCost).toLocaleString("en-IN")}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/explore/${dest.id}`)}
                      >
                        Details
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </PageReveal>
      </section>

      {/* Featured AI Itineraries */}
      <section className="bg-[var(--bg-surface-muted)] border-y border-[var(--border-subtle)] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <Badge tone="primary" className="mb-2">
              One-Click Templates
            </Badge>
            <h2 className="font-display text-3xl font-bold mb-2">
              Featured AI Itineraries
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Launch a complete itinerary right away or customize every detail.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {FEATURED_ITINERARIES.map((item) => (
              <Card key={item.title} className="flex flex-col justify-between gap-5">
                <div>
                  <Badge tone="neutral" className="mb-3">
                    {item.style}
                  </Badge>
                  <h3 className="font-display text-xl font-bold mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] mb-4">
                    {item.subtitle}
                  </p>
                  <div className="flex gap-4 text-xs text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {item.days} days
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wallet className="w-3.5 h-3.5" />
                      ₹{item.budget.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
                <Button
                  onClick={() =>
                    navigate("/result", {
                      state: {
                        destination: item.destination,
                        days: item.days,
                        budget: item.budget,
                        travelers: 2,
                      },
                    })
                  }
                >
                  Generate This Trip
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="font-display text-3xl font-bold mb-2">How It Works</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            From inspiration to interactive itinerary in three effortless steps.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: "01",
              title: "Choose Destination & Style",
              desc: "Use our multi-step wizard with travel-style presets, dates, currency, and budget.",
            },
            {
              step: "02",
              title: "Refine with AI",
              desc: "Swap days, make it cheaper, add food spots, and inspect routes on OpenStreetMap.",
            },
            {
              step: "03",
              title: "Save, Track & Share",
              desc: "Save trips offline, check off packing items, track expenses, and share read-only links.",
            },
          ].map((s) => (
            <Card key={s.step}>
              <span className="font-display text-3xl font-extrabold text-[var(--color-primary)] block mb-3">
                {s.step}
              </span>
              <h3 className="text-lg font-bold mb-2">{s.title}</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {s.desc}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-[var(--bg-surface-muted)] border-t border-[var(--border-subtle)] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-center mb-10">
            Loved by Travelers
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => (
              <Card key={item.name} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex gap-1 text-amber-500 mb-3" aria-label="5 out of 5 stars">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>
                <div className="pt-3 border-t border-[var(--border-subtle)]">
                  <p className="text-sm font-bold">{item.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">{item.trip}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Card className="p-8 sm:p-10 text-center bg-[var(--bg-surface)]">
          <h2 className="font-display text-2xl sm:text-3xl font-bold mb-2">
            Get weekly destination dispatches
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-lg mx-auto mb-6">
            Seasonal weather windows, hidden-gem guides, and budget-friendly
            itinerary ideas.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newsletterEmail.trim()) return;
              toast.success("Subscribed to TripPulse dispatches!");
              setNewsletterEmail("");
            }}
            className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email for newsletter"
              className="flex-1 min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm"
            />
            <Button type="submit">Subscribe</Button>
          </form>
        </Card>
      </section>
    </div>
  );
}
