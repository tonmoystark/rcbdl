import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

interface FieldProps {
  label: string;
  error?: string;
  id: string;
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? <p id={`${id}-error`} className="mt-1 text-sm text-overdue">{error}</p> : null;
}

export function Input({
  label,
  error,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & FieldProps) {
  return (
    <label htmlFor={id} className="block text-sm font-medium">
      {label}
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="mt-1 min-h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft"
        {...props}
      />
      <FieldError id={id} error={error} />
    </label>
  );
}

export function Textarea({
  label,
  error,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps) {
  return (
    <label htmlFor={id} className="block text-sm font-medium">
      {label}
      <textarea
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="mt-1 min-h-24 w-full rounded-lg border border-border bg-surface px-3 py-2 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft"
        {...props}
      />
      <FieldError id={id} error={error} />
    </label>
  );
}

export function Select({
  label,
  error,
  id,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & FieldProps) {
  return (
    <label htmlFor={id} className="block text-sm font-medium">
      {label}
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="mt-1 min-h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft"
        {...props}
      >
        {children}
      </select>
      <FieldError id={id} error={error} />
    </label>
  );
}

export function Checkbox({
  label,
  error,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & FieldProps) {
  return (
    <label htmlFor={id} className="inline-flex items-start gap-2 text-sm">
      <input
        id={id}
        type="checkbox"
        aria-invalid={Boolean(error)}
        className="mt-0.5 size-4 accent-primary"
        {...props}
      />
      <span>{label}</span>
      <FieldError id={id} error={error} />
    </label>
  );
}
