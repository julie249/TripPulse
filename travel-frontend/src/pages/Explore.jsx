import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Heart, MapPin, ArrowRight, Compass } from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { Input, Select } from "../components/ui/Input";
import { Badge, EmptyState } from "../components/ui/Feedback";
import { apiRequest } from "../config/api";
import {
  FALLBACK_DESTINATIONS,
  getWishlist,
  toggleWishlistItem,
} from "../data/destinationsFallback";

export default function Explore() {
  const navigate = useNavigate();
  const [destinations, setDestinations] = useState(FALLBACK_DESTINATIONS);
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("all");
  const [tag, setTag] = useState("all");
  const [onlyWishlist, setOnlyWishlist] = useState(false);
  const [wishlist, setWishlist] = useState(getWishlist);

  useEffect(() => {
    document.title = "Explore Destinations — TripPulse";
    apiRequest("/destinations", { timeoutMs: 12000, retries: 0 })
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          setDestinations(res.data);
          localStorage.setItem("trippulse-destinations-cache", JSON.stringify(res.data));
        }
      })
      .catch(() => {});
  }, []);

  const regions = useMemo(
    () => ["all", ...new Set(destinations.map((d) => d.region).filter(Boolean))],
    [destinations]
  );

  const tags = useMemo(
    () => ["all", ...new Set(destinations.flatMap((d) => d.tags || []))],
    [destinations]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations.filter((d) => {
      const matchQuery =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.country.toLowerCase().includes(q) ||
        (d.vibe || "").toLowerCase().includes(q);
      const matchRegion = region === "all" || d.region === region;
      const matchTag = tag === "all" || (d.tags || []).includes(tag);
      const matchWish = !onlyWishlist || wishlist.includes(d.id);
      return matchQuery && matchRegion && matchTag && matchWish;
    });
  }, [destinations, search, region, tag, onlyWishlist, wishlist]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="primary" className="mb-2">
              Curated Atlas
            </Badge>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
              Explore Destinations
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Browse 20+ handpicked destinations with best seasons and average budgets.
            </p>
          </div>
          <Button
            variant={onlyWishlist ? "accent" : "outline"}
            onClick={() => setOnlyWishlist((p) => !p)}
          >
            <Heart className={`w-4 h-4 ${onlyWishlist ? "fill-current" : ""}`} />
            Wishlist ({wishlist.length})
          </Button>
        </div>

        <Card padding="p-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <Input
              type="search"
              icon={Search}
              placeholder="Search city, country, or vibe..."
              aria-label="Search destinations"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              aria-label="Filter by region"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            >
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r === "all" ? "All Regions" : r}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by interest tag"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
            >
              {tags.map((t) => (
                <option key={t} value={t}>
                  {t === "all" ? "All Vibes" : t}
                </option>
              ))}
            </Select>
          </div>
        </Card>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No destinations match your filters"
            description="Try clearing your search or switching region/vibe filters."
            action={
              <Button
                onClick={() => {
                  setSearch("");
                  setRegion("all");
                  setTag("all");
                  setOnlyWishlist(false);
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((d) => {
              const wished = wishlist.includes(d.id);
              return (
                <Card
                  key={d.id}
                  padding="p-0"
                  className="overflow-hidden flex flex-col group"
                >
                  <div className="relative h-52 overflow-hidden bg-[var(--bg-surface-muted)]">
                    <img
                      src={d.image}
                      alt={`${d.name}, ${d.country}`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <button
                      type="button"
                      onClick={() => setWishlist(toggleWishlistItem(d.id))}
                      aria-label={wished ? `Remove ${d.name} from wishlist` : `Add ${d.name} to wishlist`}
                      className="absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
                    >
                      <Heart className={`w-4 h-4 ${wished ? "fill-rose-500 text-rose-500" : ""}`} />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                          {d.country}
                        </span>
                        <span>{d.bestMonths}</span>
                      </div>
                      <h2 className="font-display text-xl font-bold mb-1.5">
                        {d.name}
                      </h2>
                      <p className="text-sm text-[var(--text-secondary)] line-clamp-2 mb-3">
                        {d.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(d.tags || []).map((t) => (
                          <Badge key={t} tone="neutral">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
                      <span className="text-sm font-bold text-[var(--color-primary)]">
                        ~₹{Number(d.avgCost).toLocaleString("en-IN")}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/explore/${d.id}`)}
                        >
                          Guide
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            navigate("/plan", {
                              state: {
                                destination: d.name,
                                days: 4,
                                budget: d.avgCost,
                                interests: d.tags,
                              },
                            })
                          }
                        >
                          Plan
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
