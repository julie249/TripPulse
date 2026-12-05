import React from "react";
import { Loader2 } from "lucide-react";

export function Spinner({ size = "md", label = "Loading..." }) {
  const sizes = { sm: "w-4 h-4", md: "w-6 h-6", lg: "w-10 h-10" };
  return (
    <span className="inline-flex items-center gap-2" role="status" aria-label={label}>
      <Loader2 className={`${sizes[size] || sizes.md} animate-spin text-[var(--color-primary)]`} />
    </span>
  );
}

export function Skeleton({ className = "h-4 w-full" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-[var(--bg-surface-muted)] ${className}`}
    />
  );
}

const BADGE_STYLES = {
  primary: "bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
  accent: "bg-[var(--color-accent-soft)] text-[var(--color-accent)]",
  success: "bg-[var(--color-success-soft)] text-[var(--color-success)]",
  warning: "bg-[var(--color-warning-soft)] text-[var(--color-warning)]",
  danger: "bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
  neutral: "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]",
};

export function Badge({ children, tone = "primary", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${BADGE_STYLES[tone] || BADGE_STYLES.primary} ${className}`}
    >
      {children}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center mb-4">
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">{title}</h2>
      {description && (
        <p className="text-sm text-[var(--text-secondary)] max-w-md mb-6">{description}</p>
      )}
      {action}
    </div>
  );
}
