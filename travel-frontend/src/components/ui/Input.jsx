import React, { useId } from "react";

const baseFieldClass =
  "w-full min-h-[44px] rounded-xl border bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border-[var(--border-strong)] px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:border-[var(--color-primary)]";

export function Input({
  label,
  error,
  icon: Icon,
  rightElement,
  className = "",
  id: providedId,
  ...props
}) {
  const autoId = useId();
  const id = providedId || autoId;
  const errId = `${id}-error`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="absolute left-3.5 w-4 h-4 text-[var(--text-muted)] pointer-events-none"
          />
        )}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errId : undefined}
          className={`${baseFieldClass} ${Icon ? "pl-10" : ""} ${rightElement ? "pr-11" : ""} ${
            error ? "border-[var(--color-danger)]" : ""
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2 flex items-center">{rightElement}</div>
        )}
      </div>
      {error && (
        <p id={errId} role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Select({ label, error, children, className = "", id: providedId, ...props }) {
  const autoId = useId();
  const id = providedId || autoId;
  const errId = `${id}-error`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
        >
          {label}
        </label>
      )}
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className={`${baseFieldClass} ${error ? "border-[var(--color-danger)]" : ""} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errId} role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Textarea({ label, error, className = "", id: providedId, ...props }) {
  const autoId = useId();
  const id = providedId || autoId;
  const errId = `${id}-error`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5"
        >
          {label}
        </label>
      )}
      <textarea
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className={`${baseFieldClass} min-h-[100px] ${
          error ? "border-[var(--color-danger)]" : ""
        } ${className}`}
        {...props}
      />
      {error && (
        <p id={errId} role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
