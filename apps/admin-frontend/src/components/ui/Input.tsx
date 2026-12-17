import type {
  InputHTMLAttributes,
  ReactNode,
} from "react";

import clsx from "clsx";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;

  hint?: string;

  error?: string;

  leftIcon?: ReactNode;

  rightIcon?: ReactNode;

  fullWidth?: boolean;
};

export default function Input({
  label,
  hint,
  error,
  leftIcon,
  rightIcon,
  fullWidth = true,
  className,
  id,
  ...props
}: InputProps) {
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

          {props.required && (
            <span className="ml-1 text-brand-600">*</span>
          )}
        </label>
      )}

      <div className="relative">
        {leftIcon && (
          <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-faint">
            {leftIcon}
          </div>
        )}

        <input
          {...props}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            errorId ?? hintId
          }
          className={clsx(
            "h-10 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink shadow-sm outline-none transition",
            "placeholder:text-faint",
            "hover:border-line-strong",
            "focus:border-brand-500 focus:ring-4 focus:ring-brand-100",
            "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-subtle",
            leftIcon && "pl-10",
            rightIcon && "pr-10",
            error &&
              "border-negative-600 focus:border-negative-600 focus:ring-negative-100",
            className,
          )}
        />

        {rightIcon && (
          <div className="absolute inset-y-0 right-3 flex items-center text-faint">
            {rightIcon}
          </div>
        )}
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
