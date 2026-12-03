import * as React from "react";
import { cn } from "@/lib/utils";

/** Shared look for text inputs: raised ground, a 3:1 hairline, ink text, muted sans placeholder. */
export const INPUT =
  "w-full rounded-lg border border-line-strong bg-ground-raised px-3.5 text-body text-ink placeholder:text-ink-muted transition-colors hover:border-ink/55 focus:border-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:text-ink-muted";

interface FieldShellProps {
  id: string;
  label: React.ReactNode;
  /** Shown under the label, wraps rather than truncating. */
  hint?: React.ReactNode;
  error?: string | null;
  className?: string;
  children: React.ReactNode;
}

/** Label, hint, control and error, wired with aria-describedby by the controls below. */
function FieldShell({ id, label, hint, error, className, children }: FieldShellProps) {
  return (
    <div className={cn("flex h-full min-w-0 flex-col", className)}>
      <label htmlFor={id} className="text-small font-medium text-ink">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-caption text-ink-muted">
          {hint}
        </p>
      )}
      {/* mt-auto: in a grid row, inputs line up even when one hint wraps */}
      <div className="mt-auto pt-2">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-caption text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id: string, hint: unknown, error: unknown) =>
  [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;

export interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  /** Unit shown inside the input on the right, e.g. "cm". */
  unit?: string;
  fieldClassName?: string;
}

export const Field = React.forwardRef<HTMLInputElement, FieldProps>(({ id, label, hint, error, unit, className, fieldClassName, ...rest }, ref) => (
  <FieldShell id={id} label={label} hint={hint} error={error} className={fieldClassName}>
    <div className="relative">
      <input
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cn(INPUT, "nums h-11", unit && "pr-11", error && "border-danger", className)}
        {...rest}
      />
      {unit && (
        <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-small text-ink-muted" aria-hidden="true">
          {unit}
        </span>
      )}
    </div>
  </FieldShell>
));
Field.displayName = "Field";

export interface TextAreaFieldProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  fieldClassName?: string;
}

export const TextAreaField = React.forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(({ id, label, hint, error, className, fieldClassName, ...rest }, ref) => (
  <FieldShell id={id} label={label} hint={hint} error={error} className={fieldClassName}>
    <textarea
      ref={ref}
      id={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(id, hint, error)}
      className={cn(INPUT, "resize-none py-2.5 leading-relaxed", className)}
      {...rest}
    />
  </FieldShell>
));
TextAreaField.displayName = "TextAreaField";
