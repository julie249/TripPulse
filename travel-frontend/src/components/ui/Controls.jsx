import React, { useId, useState } from "react";
import { ChevronDown, X } from "lucide-react";

export function Combobox({
  label,
  options = [],
  value,
  onChange,
  placeholder = "Search or type...",
  error,
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const filtered = options.filter((opt) =>
    opt.toLowerCase().includes((value || "").toLowerCase())
  );

  return (
    <div className="relative w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        value={value}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        className={`w-full min-h-[44px] rounded-xl border bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border-[var(--border-strong)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--color-primary)] ${
          error ? "border-[var(--color-danger)]" : ""
        }`}
      />
      {open && filtered.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-[50] mt-1.5 w-full max-h-52 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-lg)] py-1"
        >
          {filtered.slice(0, 8).map((opt) => (
            <li key={opt}>
              <button
                type="button"
                onMouseDown={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className="w-full text-left px-3.5 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
              >
                {opt}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}

export function DateRangePicker({
  startDate,
  endDate,
  onStartChange,
  onEndChange,
  minDate,
}) {
  const startId = useId();
  const endId = useId();
  const today = minDate || new Date().toISOString().split("T")[0];

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div>
        <label
          htmlFor={startId}
          className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
        >
          Start Date
        </label>
        <input
          id={startId}
          type="date"
          min={today}
          value={startDate || ""}
          onChange={(e) => onStartChange(e.target.value)}
          className="w-full min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] px-3.5 py-2 text-sm"
        />
      </div>
      <div>
        <label
          htmlFor={endId}
          className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
        >
          End Date
        </label>
        <input
          id={endId}
          type="date"
          min={startDate || today}
          value={endDate || ""}
          onChange={(e) => onEndChange(e.target.value)}
          className="w-full min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] px-3.5 py-2 text-sm"
        />
      </div>
    </div>
  );
}

export function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  formatValue,
  onChange,
}) {
  const id = useId();
  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-sm mb-2">
        <label htmlFor={id} className="font-medium text-[var(--text-secondary)]">
          {label}
        </label>
        <span className="font-bold text-[var(--color-primary)]">
          {formatValue ? formatValue(value) : value}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--color-primary)] cursor-pointer h-2 rounded-lg"
      />
    </div>
  );
}

export function Tabs({ tabs = [], activeId, onChange }) {
  return (
    <div
      role="tablist"
      className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`min-h-[38px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              active
                ? "bg-[var(--bg-surface)] text-[var(--color-primary)] shadow-[var(--shadow-sm)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function Accordion({ items = [] }) {
  const [openIndex, setOpenIndex] = useState(0);
  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.title}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              className="w-full min-h-[52px] px-5 py-3.5 flex items-center justify-between gap-4 text-left font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <span>{item.title}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-4 pt-1 text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)]">
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function Drawer({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Drawer"}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-lg)] border-l border-[var(--border-subtle)] p-6 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Tooltip({ text, children }) {
  return (
    <span className="relative group inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--text-primary)] text-[var(--bg-canvas)] whitespace-nowrap z-[60] shadow-[var(--shadow-sm)]"
      >
        {text}
      </span>
    </span>
  );
}

export function Avatar({ name = "User", size = "md" }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
  const dims =
    size === "lg" ? "w-16 h-16 text-xl" : size === "sm" ? "w-8 h-8 text-xs" : "w-10 h-10 text-sm";

  return (
    <div
      aria-label={name}
      className={`${dims} rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold flex items-center justify-center shrink-0`}
    >
      {initials || "U"}
    </div>
  );
}

export function Progress({ value = 0, max = 100, label }) {
  const pct = Math.min(100, Math.max(0, Math.round((value / (max || 1)) * 100)));
  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)] mb-1.5">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-full h-2.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden"
      >
        <div
          className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
