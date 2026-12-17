import type {
  ReactNode,
  SelectHTMLAttributes,
} from "react";

import clsx from "clsx";
import { ChevronDown } from "lucide-react";

export type SelectOption = {
  label: string;
  value: string;
};

type SelectProps =
  SelectHTMLAttributes<HTMLSelectElement> & {
    label?: string;

    hint?: string;

    error?: string;

    options: SelectOption[];

    placeholder?: string;

    fullWidth?: boolean;

    leftIcon?: ReactNode;
  };

export default function Select({
  label,
  hint,
  error,
  options,
  placeholder,
  fullWidth = true,
  leftIcon,
  className,
  id,
  ...props
}: SelectProps) {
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
          <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-faint">
            {leftIcon}
          </div>
        )}

        <select
          {...props}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            errorId ?? hintId
          }
          className={clsx(
            "h-10 w-full appearance-none rounded-control border border-line bg-surface px-3 pr-10 text-sm text-ink shadow-sm outline-none transition",
            "hover:border-line-strong",
            "focus:border-brand-500 focus:ring-4 focus:ring-brand-100",
            "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-subtle",
            leftIcon && "pl-10",
            error &&
              "border-negative-600 focus:border-negative-600 focus:ring-negative-100",
            className,
          )}
        >
          {placeholder && (
            <option value="">{placeholder}</option>
          )}

          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>

        <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-faint">
          <ChevronDown size={16} />
        </div>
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
