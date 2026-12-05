import React, { useState } from "react";
import { Mail, User, Send, Phone, MapPin } from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { Input, Textarea } from "../components/ui/Input";
import { Badge } from "../components/ui/Feedback";
import { Accordion } from "../components/ui/Controls";
import { useToast } from "../context/ToastContext";

const FAQS = [
  {
    title: "How does TripPulse generate itineraries?",
    content:
      "TripPulse uses Groq AI models with curated travel prompts to build realistic day-by-day plans, local food picks, hotel styles, and map coordinates tailored to your budget.",
  },
  {
    title: "Why does the first request sometimes take up to a minute?",
    content:
      "If the backend is hosted on a free-tier Render instance, it spins down after inactivity. TripPulse pings /health on startup and automatically retries with a cold-start indicator.",
  },
  {
    title: "Can I access my saved trips offline?",
    content:
      "Yes. TripPulse caches your saved trips locally and includes PWA support so you can view itineraries even on spotty connections.",
  },
  {
    title: "Can I edit or regenerate parts of an itinerary?",
    content:
      "Yes! Use the refinement chips on the Result page (e.g., Make it cheaper, Add more food, Swap day 2) or reorder/edit activities inside Trip Details.",
  },
];

export default function Contact() {
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "Please enter your name.";
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Please enter a valid email.";
    }
    if (!form.message.trim()) next.message = "Please enter a message.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    toast.success("Message received! We'll get back to you soon.");
    setForm({ name: "", email: "", message: "" });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] text-[var(--text-primary)] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-16">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-5">
            <Badge tone="primary">Support & FAQ</Badge>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
              Get in Touch
            </h1>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Have questions, feedback, or feature requests for TripPulse? Send us
              a message or browse frequently asked questions below.
            </p>

            <div className="space-y-3 text-sm pt-2">
              <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                <Mail className="w-4 h-4 text-[var(--color-primary)]" />
                <span>support@trippulse.app</span>
              </div>
              <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                <Phone className="w-4 h-4 text-[var(--color-secondary)]" />
                <span>+91 98765 43210</span>
              </div>
              <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                <MapPin className="w-4 h-4 text-[var(--color-accent)]" />
                <span>India</span>
              </div>
            </div>
          </div>

          <Card>
            <h2 className="text-xl font-bold mb-5">Send a Message</h2>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Your Name"
                icon={User}
                placeholder="Alex Rivera"
                value={form.name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, name: e.target.value }));
                  if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                }}
                error={errors.name}
              />
              <Input
                label="Email"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => {
                  setForm((p) => ({ ...p, email: e.target.value }));
                  if (errors.email) setErrors((p) => ({ ...p, email: "" }));
                }}
                error={errors.email}
              />
              <Textarea
                label="Message"
                placeholder="How can we help?"
                value={form.message}
                onChange={(e) => {
                  setForm((p) => ({ ...p, message: e.target.value }));
                  if (errors.message) setErrors((p) => ({ ...p, message: "" }));
                }}
                error={errors.message}
              />
              <Button type="submit" size="lg" className="w-full">
                <Send className="w-4 h-4" />
                Send Message
              </Button>
            </form>
          </Card>
        </div>

        <section aria-label="Frequently Asked Questions" className="max-w-3xl mx-auto">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-center mb-6">
            Frequently Asked Questions
          </h2>
          <Accordion items={FAQS} />
        </section>
      </div>
    </div>
  );
}
