import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapPin,
  Trash2,
  Calendar,
  Wallet,
  Search,
  Eye,
  Compass,
  RefreshCw,
  Heart,
  GripVertical,
} from "lucide-react";
import DeleteModal from "../components/DeleteModal";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { Input, Select } from "../components/ui/Input";
import { Badge, EmptyState, Skeleton } from "../components/ui/Feedback";
import { apiRequest } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { FALLBACK_DESTINATIONS } from "../data/destinationsFallback";

const OFFLINE_CACHE_KEY = "trippulse-saved-trips-cache";

function getCoverImage(dest) {
  const match = FALLBACK_DESTINATIONS.find((d) =>
    (dest || "").toLowerCase().includes(d.name.toLowerCase().split(" ")[0])
  );
  return (
    match?.image ||
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80"
  );
}

export default function SavedTrips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slowNotice, setSlowNotice] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortOrder, setSortOrder] = useState("custom");
  const [selectedId, setSelectedId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);

  const { token } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const fetchTrips = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/get-trips", {
        token,
        timeoutMs: 35000,
        retries: 1,
        onSlow: setSlowNotice,
      });
      const list = Array.isArray(data) ? data : [];
      setTrips(list);
      localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(list));
    } catch (err) {
      try {
        const cached = JSON.parse(localStorage.getItem(OFFLINE_CACHE_KEY) || "null");
        if (Array.isArray(cached) && cached.length > 0) {
          setTrips(cached);
          toast.info("Showing offline cached trips while server wakes up.");
          return;
        }
      } catch {
        // ignore
      }
      setError(err.message || "Could not fetch saved trips.");
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    document.title = "Saved Trips — TripPulse";
    fetchTrips();
  }, [fetchTrips]);

  const toggleFavorite = async (trip) => {
    const nextFav = !trip.favorite;
    setTrips((curr) =>
      curr.map((t) => (t._id === trip._id ? { ...t, favorite: nextFav } : t))
    );
    try {
      await apiRequest(`/update-trip/${trip._id}`, {
        method: "PUT",
        token,
        body: { favorite: nextFav },
      });
    } catch {
      setTrips((curr) =>
        curr.map((t) => (t._id === trip._id ? { ...t, favorite: !nextFav } : t))
      );
      toast.error("Could not update favorite.");
    }
  };

  const handleDropReorder = async (targetIdx) => {
    if (dragIndex === null || dragIndex === targetIdx) return;
    const reordered = [...trips];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(targetIdx, 0, moved);
    setTrips(reordered);
    setDragIndex(null);
    localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(reordered));

    try {
      await Promise.all(
        reordered.map((t, idx) =>
          apiRequest(`/update-trip/${t._id}`, {
            method: "PUT",
            token,
            body: { order: idx },
          })
        )
      );
    } catch {
      // keep local order
    }
  };

  const confirmDelete = async () => {
    if (!selectedId) return;
    const prevTrips = trips;
    setDeleting(true);
    setTrips((curr) => curr.filter((t) => t._id !== selectedId));

    try {
      await apiRequest(`/delete-trip/${selectedId}`, {
        method: "DELETE",
        token,
      });
      toast.success("Trip deleted.");
      setSelectedId(null);
    } catch (err) {
      setTrips(prevTrips);
      toast.error(err.message || "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = trips.filter((t) => {
      const matchSearch = (t.destination || "").toLowerCase().includes(q);
      const matchFav = !onlyFavorites || Boolean(t.favorite);
      return matchSearch && matchFav;
    });
    if (sortOrder === "custom") return list;
    return [...list].sort((a, b) => {
      if (sortOrder === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortOrder === "budget-high") return Number(b.budget || 0) - Number(a.budget || 0);
      if (sortOrder === "budget-low") return Number(a.budget || 0) - Number(b.budget || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [trips, search, onlyFavorites, sortOrder]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] text-[var(--text-primary)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold">Saved Trips</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Drag cards to reorder, favorite your top picks, or open full editable details.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant={onlyFavorites ? "accent" : "outline"}
              onClick={() => setOnlyFavorites((p) => !p)}
            >
              <Heart className={`w-4 h-4 ${onlyFavorites ? "fill-current" : ""}`} />
              Favorites
            </Button>
            <Button onClick={() => navigate("/plan")}>
              <Compass className="w-4 h-4" />
              Plan New Trip
            </Button>
          </div>
        </div>

        <Card padding="p-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input
                type="search"
                icon={Search}
                placeholder="Search saved trips by destination..."
                aria-label="Search saved trips"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              aria-label="Sort saved trips"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="custom">Custom Order</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="budget-high">Budget: High to Low</option>
              <option value="budget-low">Budget: Low to High</option>
            </Select>
          </div>
        </Card>

        {loading ? (
          <div className="space-y-4">
            {slowNotice && (
              <p className="text-sm text-[var(--text-secondary)] text-center">
                Waking up the server (up to a minute on first visit)...
              </p>
            )}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
            </div>
          </div>
        ) : error ? (
          <EmptyState
            icon={Compass}
            title="Could not load saved trips"
            description={error}
            action={
              <Button onClick={fetchTrips}>
                <RefreshCw className="w-4 h-4" />
                Retry
              </Button>
            }
          />
        ) : filteredTrips.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title={search || onlyFavorites ? "No matching trips" : "No saved trips yet"}
            description={
              search || onlyFavorites
                ? "Try clearing your search or favorite filter."
                : "Generate your first AI travel itinerary and save it to view it here."
            }
            action={<Button onClick={() => navigate("/plan")}>Plan a Trip</Button>}
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrips.map((t, idx) => (
              <Card
                key={t._id}
                padding="p-0"
                draggable={sortOrder === "custom"}
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropReorder(idx)}
                className="overflow-hidden flex flex-col justify-between group"
              >
                <div className="relative h-40 overflow-hidden bg-[var(--bg-surface-muted)]">
                  <img
                    src={getCoverImage(t.destination)}
                    alt={t.destination}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between items-center">
                    {sortOrder === "custom" ? (
                      <span
                        title="Drag to reorder"
                        className="p-1.5 rounded-lg bg-black/45 text-white cursor-grab"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => toggleFavorite(t)}
                      aria-label={t.favorite ? "Unfavorite trip" : "Favorite trip"}
                      className="min-w-[38px] min-h-[38px] rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${t.favorite ? "fill-rose-500 text-rose-500" : ""}`}
                      />
                    </button>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h2 className="font-display text-xl font-bold">{t.destination}</h2>
                      <Badge tone="primary">{t.days}d</Badge>
                    </div>
                    <div className="space-y-1 text-sm text-[var(--text-secondary)]">
                      <p className="flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-[var(--color-accent)]" />
                        ₹{Number(t.budget || 0).toLocaleString("en-IN")}
                      </p>
                      <p className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[var(--text-muted)]" />
                        {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "Saved"}
                      </p>
                    </div>
                    {t.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {t.tags.map((tag) => (
                          <Badge key={tag} tone="neutral">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 pt-3 border-t border-[var(--border-subtle)]">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => navigate(`/trip/${t._id}`)}
                    >
                      <Eye className="w-4 h-4" />
                      Manage &amp; Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      aria-label={`Delete ${t.destination} trip`}
                      onClick={() => setSelectedId(t._id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <DeleteModal
        isOpen={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </div>
  );
}
