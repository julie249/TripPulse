import React from "react";

const TONES = {
  neutral:
    "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]",
  primary:
    "bg-[var(--color-primary)] text-[var(--text-on-primary)] hover:bg-[var(--color-primary-hover)]",
  ghost:
    "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]",
  danger:
    "bg-[var(--color-danger-soft)] text-[var(--color-danger)] hover:bg-[var(--color-danger)] hover:text-white",
};

export default function IconButton({
  icon: Icon,
  label,
  tone = "neutral",
  size = "md",
  className = "",
  children,
  ...props
}) {
  const sizeClass =
    size === "sm" ? "min-w-[36px] min-h-[36px] p-1.5" : "min-w-[44px] min-h-[44px] p-2.5";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClass} ${TONES[tone] || TONES.neutral} ${className}`}
      {...props}
    >
      {Icon ? <Icon className="w-4 h-4" /> : children}
    </button>
  );
}
