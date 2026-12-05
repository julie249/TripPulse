import React, { useEffect, useRef, useState } from "react";
import { MessageSquare, X, Send, Trash2, Bot, Sparkles } from "lucide-react";
import { apiRequest } from "../config/api";

const INITIAL_MESSAGE = {
  role: "bot",
  text: "Hi! I'm TripPulse AI. Ask me about destinations, packing, budgets, or local food.",
};

const SUGGESTIONS = [
  "Best time to visit Goa?",
  "What should I pack for 4 days?",
  "How to reduce my travel budget?",
];

export default function FloatingChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [loading, setLoading] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, isOpen]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { role: "user", text }]);
    if (!textOverride) setInput("");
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
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: data?.reply || "Sorry, I could not generate a reply.",
        },
      ]);
    } catch (err) {
      setError(err.message || "Could not reach AI assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[60] no-print">
      {isOpen && (
        <div
          role="dialog"
          aria-label="TripPulse AI Chat Assistant"
          className="mb-3 w-[calc(100vw-2.5rem)] sm:w-96 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-lg)] overflow-hidden flex flex-col max-h-[75vh]"
        >
          <div className="px-4 py-3 bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <div>
                <h2 className="text-sm font-bold leading-tight">TripPulse AI</h2>
                <p className="text-[11px] opacity-85">Travel Assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setMessages([INITIAL_MESSAGE]);
                  setIsFallback(false);
                  setError("");
                }}
                aria-label="Clear chat"
                title="Clear chat"
                className="p-2 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="p-2 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {isFallback && (
            <div className="px-3 py-1.5 text-xs bg-[var(--color-warning-soft)] text-[var(--color-warning)] font-medium">
              AI is offline, showing a basic reply.
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[var(--bg-canvas)]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === "user"
                      ? "bg-[var(--color-primary)] text-[var(--text-on-primary)] rounded-br-sm"
                      : "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-bl-sm"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                  Thinking...
                </div>
              </div>
            )}

            {error && (
              <div className="text-xs text-[var(--color-danger)] bg-[var(--color-danger-soft)] px-3 py-2 rounded-xl">
                {error}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {messages.length <= 2 && (
            <div className="px-3 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="text-xs px-2.5 py-1 rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="p-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-end gap-2">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything... (Enter to send)"
              aria-label="Chat message"
              className="flex-1 min-h-[40px] max-h-24 resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-primary)]"
            />
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close AI chat" : "Open AI chat"}
        className="min-w-[52px] min-h-[52px] px-4 rounded-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] shadow-[var(--shadow-lg)] flex items-center gap-2 font-semibold text-sm cursor-pointer transition-transform hover:scale-105"
      >
        <MessageSquare className="w-5 h-5" />
        <span className="hidden sm:inline">{isOpen ? "Close" : "AI Chat"}</span>
      </button>
    </div>
  );
}
