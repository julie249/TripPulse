import React from "react";
import Card from "../components/ui/Card";
import { Badge } from "../components/ui/Feedback";

export function Privacy() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Card className="space-y-4">
          <Badge tone="primary">Legal</Badge>
          <h1 className="font-display text-3xl font-extrabold">Privacy Policy</h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            TripPulse stores your account details (name, email, hashed password)
            and saved itineraries solely to provide your trip planning workspace.
            Theme preferences, drafts, and wishlists are stored locally in your
            browser.
          </p>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            We do not sell your personal information or embed third-party ad
            trackers. AI prompts are processed only to generate your requested
            travel itineraries and chat replies.
          </p>
        </Card>
      </div>
    </div>
  );
}

export function Terms() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Card className="space-y-4">
          <Badge tone="primary">Legal</Badge>
          <h1 className="font-display text-3xl font-extrabold">Terms of Service</h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            TripPulse itineraries, budget estimates, and weather insights are
            provided for informational travel planning purposes. Always verify
            local advisories, opening hours, visa rules, and booking prices
            before traveling.
          </p>
        </Card>
      </div>
    </div>
  );
}
