import type {
  ReactNode,
  TextareaHTMLAttributes,
} from "react";

import clsx from "clsx";

type TextareaProps =
  TextareaHTMLAttributes<HTMLTextAreaElement> & {
    label?: string;

    hint?: string;

    error?: string;

    leftIcon?: ReactNode;

    fullWidth?: boolean;
  };

export default function Textarea({
  label,
  hint,
  error,
  leftIcon,
  fullWidth = true,
  className,
  id,
  ...props
}: TextareaProps) {
  const hintId =
    hint && !error && id
      ? `${id}-hint`
      : undefined;

  const errorId = error && id ? `${id}-error` : undefined;

  return (
    <div
      className={clsx(
        "space-y-1.5",
        fullWidth && "w-full",
      )}
    >
      {label && (
        <label
          htmlFor={id}
          className="block text-[13px] font-medium text-ink-soft"
        >
          {label}
        </label>
      )}

      <div className="relative">
        {leftIcon && (
          <div className="pointer-events-none absolute left-3 top-3 text-faint">
            {leftIcon}
          </div>
        )}

        <textarea
          {...props}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            errorId ?? hintId
          }
          className={clsx(
            "min-h-[132px] w-full resize-y rounded-control border border-line bg-surface px-3 py-2.5 text-sm text-ink shadow-sm outline-none transition",
            "placeholder:text-faint",
            "hover:border-line-strong",
            "focus:border-brand-500 focus:ring-4 focus:ring-brand-100",
            "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-subtle",
            leftIcon && "pl-10",
            error &&
              "border-negative-600 focus:border-negative-600 focus:ring-negative-100",
            className,
          )}
        />
      </div>

      {error ? (
        <p
          id={errorId}
          className="text-xs text-negative-600"
        >
          {error}
        </p>
      ) : (
        hint && (
          <p
            id={hintId}
            className="text-xs leading-5 text-faint"
          >
            {hint}
          </p>
        )
      )}
    </div>
  );
}
