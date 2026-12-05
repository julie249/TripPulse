import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeftRight, CloudSun, Wallet, Calendar, Sparkles } from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { Select } from "../components/ui/Input";
import { Badge } from "../components/ui/Feedback";
import { apiRequest } from "../config/api";
import { FALLBACK_DESTINATIONS } from "../data/destinationsFallback";

export default function Compare() {
  const navigate = useNavigate();
  const [first, setFirst] = useState("Goa");
  const [second, setSecond] = useState("Jaipur");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runCompare = async (a = first, b = second) => {
    setLoading(true);
    try {
      const res = await apiRequest("/compare", {
        method: "POST",
        body: { first: a, second: b },
        timeoutMs: 20000,
      });
      setResult(res?.data || null);
    } catch {
      const dA = FALLBACK_DESTINATIONS.find((d) => d.name === a) || FALLBACK_DESTINATIONS[0];
      const dB = FALLBACK_DESTINATIONS.find((d) => d.name === b) || FALLBACK_DESTINATIONS[1];
      setResult({ first: dA, second: dB });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Compare Destinations — TripPulse";
    runCompare("Goa", "Jaipur");
  }, []);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <Badge tone="primary" className="mb-2">
            Side-by-Side
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold mb-2">
            Compare Destinations
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Weigh cost, live weather, best travel season, and vibe before you book.
          </p>
        </div>

        <Card padding="p-5">
          <div className="grid sm:grid-cols-11 gap-3 items-end">
            <div className="sm:col-span-4">
              <Select
                label="First Destination"
                value={first}
                onChange={(e) => setFirst(e.target.value)}
              >
                {FALLBACK_DESTINATIONS.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-1 flex justify-center pb-2">
              <ArrowLeftRight className="w-5 h-5 text-[var(--text-muted)]" />
            </div>
            <div className="sm:col-span-4">
              <Select
                label="Second Destination"
                value={second}
                onChange={(e) => setSecond(e.target.value)}
              >
                {FALLBACK_DESTINATIONS.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Button
                className="w-full"
                loading={loading}
                onClick={() => runCompare(first, second)}
              >
                Compare
              </Button>
            </div>
          </div>
        </Card>

        {result && (
          <div className="grid md:grid-cols-2 gap-6">
            {[result.first, result.second].map((dest, idx) => (
              <Card key={`${dest.name}-${idx}`} className="space-y-4">
                {dest.image && (
                  <div className="h-44 rounded-xl overflow-hidden bg-[var(--bg-surface-muted)]">
                    <img
                      src={dest.image}
                      alt={dest.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div>
                  <h2 className="font-display text-2xl font-extrabold">{dest.name}</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {dest.country || ""} • {dest.vibe}
                  </p>
                </div>
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                    <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <Wallet className="w-4 h-4 text-[var(--color-accent)]" />
                      Avg. 4-Day Cost
                    </span>
                    <strong>₹{Number(dest.avgCost || 20000).toLocaleString("en-IN")}</strong>
                  </div>
                  <div className="flex justify-between p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                    <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <Calendar className="w-4 h-4 text-[var(--color-primary)]" />
                      Best Months
                    </span>
                    <strong>{dest.bestMonths}</strong>
                  </div>
                  <div className="flex justify-between p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                    <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <CloudSun className="w-4 h-4 text-[var(--color-secondary)]" />
                      Live Weather
                    </span>
                    <strong className="capitalize">
                      {dest.weather
                        ? `${dest.weather.temp}°C • ${dest.weather.condition}`
                        : "Check on plan"}
                    </strong>
                  </div>
                </div>
                <Button
                  className="w-full"
                  onClick={() =>
                    navigate("/plan", {
                      state: {
                        destination: dest.name,
                        days: 4,
                        budget: dest.avgCost || 20000,
                      },
                    })
                  }
                >
                  <Sparkles className="w-4 h-4" />
                  Plan {dest.name}
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
