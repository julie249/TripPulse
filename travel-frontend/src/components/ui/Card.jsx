import React from "react";

export default function Card({ children, className = "", padding = "p-6", ...props }) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-md)] ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
