import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Compass,
  Heart,
  MapPin,
  Sparkles,
  Wallet,
  CloudSun,
} from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { Badge, EmptyState } from "../components/ui/Feedback";
import MapView from "../components/MapView";
import { apiRequest } from "../config/api";
import {
  FALLBACK_DESTINATIONS,
  getWishlist,
  toggleWishlistItem,
} from "../data/destinationsFallback";

export default function DestinationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [destinations, setDestinations] = useState(FALLBACK_DESTINATIONS);
  const [weather, setWeather] = useState(null);
  const [wishlist, setWishlist] = useState(getWishlist);

  useEffect(() => {
    apiRequest("/destinations", { timeoutMs: 12000, retries: 0 })
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          setDestinations(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const dest = destinations.find((d) => d.id === id);

  useEffect(() => {
    if (!dest) return;
    document.title = `${dest.name} Travel Guide — TripPulse`;
    apiRequest(`/weather?city=${encodeURIComponent(dest.name)}`, {
      timeoutMs: 15000,
      retries: 0,
    })
      .then(setWeather)
      .catch(() => setWeather(null));
  }, [dest]);

  if (!dest) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <EmptyState
          icon={Compass}
          title="Destination not found"
          description="Explore our curated atlas to find another destination."
          action={<Button onClick={() => navigate("/explore")}>Back to Explore</Button>}
        />
      </div>
    );
  }

  const wished = wishlist.includes(dest.id);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Button variant="outline" size="sm" onClick={() => navigate("/explore")}>
            <ArrowLeft className="w-4 h-4" />
            All Destinations
          </Button>
          <Button
            variant={wished ? "accent" : "secondary"}
            size="sm"
            onClick={() => setWishlist(toggleWishlistItem(dest.id))}
          >
            <Heart className={`w-4 h-4 ${wished ? "fill-current" : ""}`} />
            {wished ? "Saved to Wishlist" : "Add to Wishlist"}
          </Button>
        </div>

        <div className="relative h-72 sm:h-96 rounded-3xl overflow-hidden shadow-[var(--shadow-lg)]">
          <img
            src={dest.image}
            alt={`${dest.name}, ${dest.country}`}
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10 text-white"
            style={{
              background:
                "linear-gradient(to top, rgba(11,15,20,0.85), rgba(11,15,20,0.15))",
            }}
          >
            <div className="flex flex-wrap gap-2 mb-3">
              {(dest.tags || []).map((t) => (
                <span
                  key={t}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-md"
                >
                  {t}
                </span>
              ))}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold">
              {dest.name}
            </h1>
            <p className="text-sm sm:text-base text-white/85 flex items-center gap-1.5 mt-1">
              <MapPin className="w-4 h-4" />
              {dest.country} • {dest.vibe}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <p className="text-xs font-semibold uppercase text-[var(--text-muted)] mb-1 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[var(--color-primary)]" />
              Best Time to Visit
            </p>
            <p className="text-lg font-bold">{dest.bestMonths}</p>
          </Card>
          <Card>
            <p className="text-xs font-semibold uppercase text-[var(--text-muted)] mb-1 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-[var(--color-accent)]" />
              Avg. 4-Day Budget
            </p>
            <p className="text-lg font-bold">
              ₹{Number(dest.avgCost).toLocaleString("en-IN")}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-semibold uppercase text-[var(--text-muted)] mb-1 flex items-center gap-1.5">
              <CloudSun className="w-4 h-4 text-[var(--color-secondary)]" />
              Live Weather
            </p>
            <p className="text-lg font-bold capitalize">
              {weather
                ? `${Math.round(weather.temperature)}°C • ${weather.condition}`
                : "Checking..."}
            </p>
          </Card>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-2xl font-bold">Editorial Overview</h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {dest.description}
            </p>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Top Highlights
              </h3>
              <div className="flex flex-wrap gap-2">
                {(dest.highlights || []).map((h) => (
                  <Badge key={h} tone="primary">
                    {h}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="pt-4">
              <Button
                size="lg"
                className="w-full"
                onClick={() =>
                  navigate("/plan", {
                    state: {
                      destination: dest.name,
                      days: 4,
                      budget: dest.avgCost,
                      interests: dest.tags,
                    },
                  })
                }
              >
                <Sparkles className="w-4 h-4" />
                Plan AI Trip to {dest.name}
              </Button>
            </div>
          </Card>

          <Card className="lg:col-span-6" padding="p-4">
            <MapView
              places={[
                { name: dest.name, lat: dest.lat, lng: dest.lng },
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
