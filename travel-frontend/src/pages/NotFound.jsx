import React from "react";
import { useNavigate } from "react-router-dom";
import { Compass, Home } from "lucide-react";
import Button from "../components/ui/Button";
import { EmptyState } from "../components/ui/Feedback";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full">
        <EmptyState
          icon={Compass}
          title="404 — Page Not Found"
          description="The page you're looking for doesn't exist or may have been moved."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={() => navigate("/")}>
                <Home className="w-4 h-4" />
                Go Home
              </Button>
              <Button variant="outline" onClick={() => navigate("/plan")}>
                Plan a Trip
              </Button>
            </div>
          }
        />
      </div>
    </div>
  );
}
