import React, { Suspense, lazy, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";
import { I18nProvider } from "./context/I18nContext";
import ErrorBoundary from "./components/ErrorBoundary";
import Navbar from "./components/Navbar";
import MobileTabBar from "./components/MobileTabBar";
import Footer from "./components/Footer";
import FloatingChat from "./components/FloatingChat";
import ProtectedRoute from "./components/ProtectedRoute";
import { Spinner } from "./components/ui/Feedback";
import { wakeUpServer } from "./config/api";

const Landing = lazy(() => import("./pages/Landing"));
const Explore = lazy(() => import("./pages/Explore"));
const DestinationDetail = lazy(() => import("./pages/DestinationDetail"));
const Compare = lazy(() => import("./pages/Compare"));
const PlanTrip = lazy(() => import("./pages/PlanTrip"));
const Result = lazy(() => import("./pages/Result"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Loading = lazy(() => import("./pages/Loading"));
const TripDetails = lazy(() => import("./pages/TripDetails"));
const SavedTrips = lazy(() => import("./pages/SavedTrips"));
const Profile = lazy(() => import("./pages/Profile"));
const ChatAssistant = lazy(() => import("./pages/ChatAssistant"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Privacy = lazy(() =>
  import("./pages/Legal").then((m) => ({ default: m.Privacy }))
);
const Terms = lazy(() =>
  import("./pages/Legal").then((m) => ({ default: m.Terms }))
);

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-[var(--bg-canvas)]">
      <Spinner size="lg" label="Loading page..." />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    wakeUpServer();
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            <ToastProvider>
              <Router>
                <a href="#main-content" className="skip-link">
                  Skip to content
                </a>
                <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
                  <Navbar />
                  <main id="main-content" className="flex-1">
                    <Suspense fallback={<PageFallback />}>
                      <Routes>
                        <Route path="/" element={<Landing />} />
                        <Route path="/explore" element={<Explore />} />
                        <Route path="/explore/:id" element={<DestinationDetail />} />
                        <Route path="/compare" element={<Compare />} />
                        <Route path="/plan" element={<PlanTrip />} />
                        <Route path="/result" element={<Result />} />
                        <Route path="/result/:id" element={<Result />} />
                        <Route path="/share/:id" element={<Result isShared />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/privacy" element={<Privacy />} />
                        <Route path="/terms" element={<Terms />} />
                        <Route path="/loading" element={<Loading />} />
                        <Route path="/chat" element={<ChatAssistant />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />

                        <Route
                          path="/saved"
                          element={
                            <ProtectedRoute>
                              <SavedTrips />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/saved-trips"
                          element={
                            <ProtectedRoute>
                              <SavedTrips />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/profile"
                          element={
                            <ProtectedRoute>
                              <Profile />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/trip/:id"
                          element={
                            <ProtectedRoute>
                              <TripDetails />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/trip-details"
                          element={
                            <ProtectedRoute>
                              <TripDetails />
                            </ProtectedRoute>
                          }
                        />
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Suspense>
                  </main>
                  <Footer />
                  <MobileTabBar />
                  <FloatingChat />
                </div>
              </Router>
            </ToastProvider>
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
