import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Edit2,
  Save,
  Plane,
  Wallet,
  MapPin,
  Award,
  Activity,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { Input, Select } from "../components/ui/Input";
import { Avatar } from "../components/ui/Controls";
import { Badge, Skeleton } from "../components/ui/Feedback";
import { apiRequest } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { getActivityFeed } from "../utils/analytics";

export default function Profile() {
  const { user, token, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [tempName, setTempName] = useState(user?.name || "Traveler");
  const [prefs, setPrefs] = useState({
    currency: user?.preferences?.currency || "INR",
    units: user?.preferences?.units || "metric",
    travelStyle: user?.preferences?.travelStyle || "Balanced",
  });
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const activityFeed = useMemo(() => getActivityFeed().slice(0, 6), []);

  useEffect(() => {
    document.title = "Profile & Preferences — TripPulse";
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    Promise.all([
      apiRequest("/get-trips", { token, timeoutMs: 25000 }).catch(() => []),
      apiRequest("/profile", { token, timeoutMs: 25000 }).catch(() => null),
    ])
      .then(([tripsData, profileRes]) => {
        if (!active) return;
        if (Array.isArray(tripsData)) setTrips(tripsData);
        if (profileRes?.data) {
          setTempName(profileRes.data.name || user?.name || "Traveler");
          if (profileRes.data.preferences) {
            setPrefs(profileRes.data.preferences);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, user?.name]);

  const handleSaveProfile = async (nextName, nextPrefs) => {
    setSavingPrefs(true);
    try {
      const res = await apiRequest("/profile", {
        method: "PUT",
        token,
        body: { name: nextName, preferences: nextPrefs },
      });
      if (res?.data) {
        updateUser(res.data);
      } else if (user) {
        updateUser({ ...user, name: nextName, preferences: nextPrefs });
      }
      setEditing(false);
      toast.success("Profile & preferences saved!");
    } catch (err) {
      toast.error(err.message || "Could not save preferences.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const totalBudget = useMemo(
    () => trips.reduce((sum, t) => sum + (Number(t.budget) || 0), 0),
    [trips]
  );

  const destinationChartData = useMemo(() => {
    const counts = trips.reduce((acc, t) => {
      if (t.destination) acc[t.destination] = (acc[t.destination] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([destination, count]) => ({
      destination,
      count,
    }));
  }, [trips]);

  const favoriteDestination =
    destinationChartData.length > 0
      ? [...destinationChartData].sort((a, b) => b.count - a.count)[0].destination
      : "None yet";

  const badges = [
    { label: "First Explorer", unlocked: true },
    { label: "Trip Collector (3+)", unlocked: trips.length >= 3 },
    { label: "Globe Trotter (5+)", unlocked: trips.length >= 5 },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] text-[var(--text-primary)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <Card>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar name={user?.name || "Traveler"} size="lg" />
              <div>
                {editing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!tempName.trim()) return;
                      handleSaveProfile(tempName.trim(), prefs);
                    }}
                    className="flex items-center gap-2"
                  >
                    <Input
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      aria-label="Edit display name"
                    />
                    <Button type="submit" size="sm" loading={savingPrefs}>
                      <Save className="w-4 h-4" />
                      Save
                    </Button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="font-display text-2xl font-extrabold">
                      {user?.name || "Traveler"}
                    </h1>
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      aria-label="Edit name"
                      className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--color-primary)] cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <p className="text-sm text-[var(--text-secondary)]">
                  {user?.email || ""}
                </p>
              </div>
            </div>

            <Button variant="outline" onClick={() => navigate("/saved")}>
              Manage Saved Trips
            </Button>
          </div>
        </Card>

        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-4">
          <Card>
            <p className="text-xs font-semibold text-[var(--text-muted)] uppercase mb-1 flex items-center gap-1.5">
              <Plane className="w-4 h-4 text-[var(--color-primary)]" />
              Total Trips
            </p>
            <p className="font-display text-3xl font-extrabold">{trips.length}</p>
          </Card>
          <Card>
            <p className="text-xs font-semibold text-[var(--text-muted)] uppercase mb-1 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-[var(--color-accent)]" />
              Planned Budget
            </p>
            <p className="font-display text-3xl font-extrabold">
              ₹{totalBudget.toLocaleString("en-IN")}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-semibold text-[var(--text-muted)] uppercase mb-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[var(--color-secondary)]" />
              Top Destination
            </p>
            <p className="font-display text-2xl font-extrabold truncate">
              {favoriteDestination}
            </p>
          </Card>
        </div>

        {/* Preferences + Badges */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <h2 className="font-display text-xl font-bold">Travel Preferences</h2>
            <Select
              label="Default Currency"
              value={prefs.currency}
              onChange={(e) => setPrefs((p) => ({ ...p, currency: e.target.value }))}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </Select>
            <Select
              label="Default Travel Style"
              value={prefs.travelStyle}
              onChange={(e) => setPrefs((p) => ({ ...p, travelStyle: e.target.value }))}
            >
              <option value="Balanced">Balanced</option>
              <option value="Backpacker">Backpacker</option>
              <option value="Luxury">Luxury</option>
              <option value="Family">Family</option>
              <option value="Adventure">Adventure</option>
            </Select>
            <Select
              label="Theme Preference"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option value="system">System Default</option>
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </Select>
            <Button
              loading={savingPrefs}
              onClick={() => handleSaveProfile(tempName, prefs)}
            >
              Save Preferences
            </Button>
          </Card>

          <Card className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold mb-3 flex items-center gap-2">
                <Award className="w-5 h-5 text-[var(--color-accent)]" />
                Achievements
              </h2>
              <div className="flex flex-wrap gap-2">
                {badges.map((b) => (
                  <Badge
                    key={b.label}
                    tone={b.unlocked ? "success" : "neutral"}
                  >
                    {b.label} {b.unlocked ? "✓" : "(Locked)"}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2 flex items-center gap-1.5">
                <Activity className="w-4 h-4" />
                Recent Activity
              </h3>
              {activityFeed.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Plan or save a trip to see your activity feed.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {activityFeed.map((ev) => (
                    <li
                      key={ev.id}
                      className="flex justify-between p-2 rounded-lg bg-[var(--bg-surface-muted)]"
                    >
                      <span className="font-medium">{ev.name.replace(/_/g, " ")}</span>
                      <span className="text-[var(--text-muted)]">
                        {new Date(ev.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>

        {/* Chart */}
        <Card>
          <h2 className="font-display text-xl font-bold mb-4">Trips by Destination</h2>
          {loading ? (
            <Skeleton className="h-56" />
          ) : destinationChartData.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-8 text-center">
              Save trips to see your travel analytics here.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={destinationChartData}>
                  <XAxis dataKey="destination" stroke="var(--text-muted)" />
                  <YAxis allowDecimals={false} stroke="var(--text-muted)" />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    fill="var(--color-primary)"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
