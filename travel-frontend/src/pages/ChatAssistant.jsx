import React, { useEffect, useRef, useState } from "react";
import { Send, Bot, User, Sparkles, Trash2, PlusCircle } from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { apiRequest } from "../config/api";
import { useToast } from "../context/ToastContext";

const CHAT_HISTORY_KEY = "trippulse-chat-history";

const INITIAL_MESSAGE = {
  role: "bot",
  text: "Hi! I'm TripPulse AI. Ask me anything about destinations, budgets, packing, or local food.",
};

const SUGGESTIONS = [
  "What should I pack for a 4-day beach trip?",
  "Best time to visit Goa?",
  "How to reduce my travel budget?",
  "Suggest must-try local food in Jaipur",
];

export default function ChatAssistant() {
  const toast = useToast();
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY) || "null");
      return Array.isArray(saved) && saved.length > 0 ? saved : [INITIAL_MESSAGE];
    } catch {
      return [INITIAL_MESSAGE];
    }
  });
  const [loading, setLoading] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    document.title = "AI Travel Chat — TripPulse";
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(chat.slice(-30)));
    } catch {
      // ignore
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, loading]);

  const sendMessage = async (preset) => {
    const text = (preset ?? message).trim();
    if (!text || loading) return;

    setChat((prev) => [...prev, { role: "user", text }]);
    if (!preset) setMessage("");
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/chat", {
        method: "POST",
        body: { message: text },
        timeoutMs: 30000,
        retries: 1,
      });

      setIsFallback(Boolean(data?.fallback));
      setChat((prev) => [
        ...prev,
        {
          role: "bot",
          text: data?.reply || "Sorry, I could not answer right now.",
        },
      ]);
    } catch (err) {
      setError(err.message || "Backend is not responding. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const addToItinerary = (replyText) => {
    try {
      const raw = sessionStorage.getItem("trippulse-last-trip");
      if (!raw) {
        toast.info("Generate a trip first to add AI suggestions to it.");
        return;
      }
      const trip = JSON.parse(raw);
      if (trip?.days?.[0]) {
        const snippet = replyText.replace(/\s+/g, " ").slice(0, 140);
        trip.days[0].tips = `${trip.days[0].tips || ""} | AI Note: ${snippet}`.trim();
        sessionStorage.setItem("trippulse-last-trip", JSON.stringify(trip));
        toast.success("Added AI tip to Day 1 of your active itinerary!");
      }
    } catch {
      toast.error("Could not update active itinerary.");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] text-[var(--text-primary)] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
                TripPulse AI Chat
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">
                Ask travel questions, packing tips, and destination advice.
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setChat([INITIAL_MESSAGE]);
              localStorage.removeItem(CHAT_HISTORY_KEY);
              setIsFallback(false);
              setError("");
            }}
          >
            <Trash2 className="w-4 h-4" />
            Clear History
          </Button>
        </div>

        <Card padding="p-0" className="overflow-hidden flex flex-col">
          {isFallback && (
            <div className="px-4 py-2 text-xs font-medium bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-b border-[var(--border-subtle)]">
              AI is offline, showing a basic reply.
            </div>
          )}

          <div className="h-[52vh] min-h-[320px] overflow-y-auto p-4 sm:p-6 space-y-4 bg-[var(--bg-canvas)]">
            {chat.map((item, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${
                  item.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {item.role === "bot" && (
                  <div className="w-8 h-8 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div className="max-w-[80%] space-y-1.5">
                  <div
                    className={`px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed ${
                      item.role === "user"
                        ? "bg-[var(--color-primary)] text-[var(--text-on-primary)] rounded-br-sm"
                        : "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-bl-sm"
                    }`}
                  >
                    {item.text}
                  </div>
                  {item.role === "bot" && idx > 0 && (
                    <button
                      type="button"
                      onClick={() => addToItinerary(item.text)}
                      className="text-xs text-[var(--color-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      Add to my itinerary
                    </button>
                  )}
                </div>

                {item.role === "user" && (
                  <div className="w-8 h-8 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-3 items-center text-sm text-[var(--text-muted)]">
                <div className="w-8 h-8 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <span>Typing...</span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-sm">
                {error}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => sendMessage(s)}
                className="text-xs px-3 py-1.5 rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3 h-3" />
                {s}
              </button>
            ))}
          </div>

          <div className="p-3 sm:p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-end gap-2">
            <textarea
              rows={1}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a travel question... (Enter to send, Shift+Enter for new line)"
              aria-label="Ask a travel question"
              className="flex-1 min-h-[44px] max-h-28 resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--color-primary)]"
            />
            <Button
              type="button"
              onClick={() => sendMessage()}
              loading={loading}
              disabled={!message.trim()}
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
