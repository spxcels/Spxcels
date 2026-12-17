import type {
  InputHTMLAttributes,
} from "react";

import clsx from "clsx";
import {
  Search,
  X,
} from "lucide-react";

type SearchInputProps =
  InputHTMLAttributes<HTMLInputElement> & {
    onClear?: () => void;
  };

export default function SearchInput({
  value,
  onClear,
  className,
  ...props
}: SearchInputProps) {
  const hasValue =
    typeof value === "string" &&
    value.length > 0;

  return (
    <div className="relative w-full">
      <Search
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
        aria-hidden="true"
      />

      <input
        {...props}
        value={value}
        className={clsx(
          "h-10 w-full rounded-control border border-line bg-surface pl-10 pr-10 text-sm text-ink shadow-sm outline-none transition",
          "placeholder:text-faint",
          "hover:border-line-strong",
          "focus:border-brand-500 focus:ring-4 focus:ring-brand-100",
          className,
        )}
        placeholder={props.placeholder ?? "Search..."}
      />

      {hasValue && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-faint transition hover:bg-surface-strong hover:text-ink"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
