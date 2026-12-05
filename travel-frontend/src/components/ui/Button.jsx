import React from "react";
import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary:
    "bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] shadow-[var(--shadow-sm)]",
  accent:
    "bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white shadow-[var(--shadow-sm)]",
  secondary:
    "bg-[var(--bg-surface-muted)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)]",
  outline:
    "bg-transparent hover:bg-[var(--bg-surface-muted)] text-[var(--text-primary)] border border-[var(--border-strong)]",
  ghost:
    "bg-transparent hover:bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]",
  danger:
    "bg-[var(--color-danger)] hover:bg-[var(--color-danger-hover)] text-white shadow-[var(--shadow-sm)]",
};

const SIZES = {
  sm: "min-h-[36px] px-3 py-1.5 text-sm rounded-lg",
  md: "min-h-[44px] px-5 py-2.5 text-sm font-semibold rounded-xl",
  lg: "min-h-[48px] px-6 py-3 text-base font-semibold rounded-xl",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
