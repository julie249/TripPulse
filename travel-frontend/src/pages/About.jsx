import React from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Wallet, Map, Brain, Compass } from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { Badge } from "../components/ui/Feedback";

export default function About() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] text-[var(--text-primary)] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="text-center max-w-3xl mx-auto">
          <Badge tone="primary" className="mb-3">
            About TripPulse
          </Badge>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold mb-4">
            Smart, personalized travel planning in seconds
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-relaxed">
            TripPulse combines fast AI itinerary generation, interactive maps,
            live destination weather, and personal trip storage so you can focus
            on enjoying your journey.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Brain,
              title: "AI Powered",
              desc: "Generates unique day-by-day plans with real places and food picks.",
            },
            {
              icon: Wallet,
              title: "Budget Friendly",
              desc: "Breaks down stay, food, and local travel within your target budget.",
            },
            {
              icon: Map,
              title: "Smart Routing",
              desc: "Displays every attraction on an interactive map with Google Maps links.",
            },
            {
              icon: Sparkles,
              title: "Always Accessible",
              desc: "Save trips, export PDFs, and chat with TripPulse AI anytime.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold mb-2">{item.title}</h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.desc}
                </p>
              </Card>
            );
          })}
        </div>

        <Card className="text-center py-10 bg-[var(--bg-surface-muted)]">
          <h2 className="font-display text-2xl font-bold mb-3">
            Ready to plan your next adventure?
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-6 max-w-xl mx-auto">
            Enter your destination, days, and budget to get a custom itinerary in
            moments.
          </p>
          <Button size="lg" onClick={() => navigate("/plan")}>
            <Compass className="w-4 h-4" />
            Plan a Trip
          </Button>
        </Card>
      </div>
    </div>
  );
}
