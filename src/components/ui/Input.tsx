import * as React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  unit?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, unit, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-xs font-mono uppercase tracking-widest text-bone-muted">
            {label}
          </label>
        )}
        <div className="relative">
          <input
            id={inputId}
            ref={ref}
            className={cn(
              "w-full rounded-md border border-bone/15 bg-night-raised px-3 py-2.5 text-sm text-bone placeholder-bone-faint",
              "transition-all duration-200",
              "focus:border-ember/50 focus:outline-none focus:ring-2 focus:ring-ember/15",
              "disabled:cursor-not-allowed disabled:opacity-40",
              error && "border-red-400/40 focus:border-red-400/50 focus:ring-red-400/15",
              unit && "pr-10",
              className
            )}
            aria-invalid={!!error}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            {...props}
          />
          {unit && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-bone-faint select-none">
              {unit}
            </span>
          )}
        </div>
        {error && (
          <p id={`${inputId}-error`} className="text-xs text-red-400 font-mono" role="alert">{error}</p>
        )}
        {hint && !error && (
          <p id={`${inputId}-hint`} className="text-xs text-bone-faint">{hint}</p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
