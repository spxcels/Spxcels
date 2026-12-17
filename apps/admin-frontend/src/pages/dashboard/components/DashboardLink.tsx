import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";

type DashboardLinkVariant =
  | "primary"
  | "secondary"
  | "ghost";

type DashboardLinkSize = "sm" | "md";

type DashboardLinkProps = {
  to: string;
  children: ReactNode;

  variant?: DashboardLinkVariant;
  size?: DashboardLinkSize;

  leftIcon?: ReactNode;
  rightIcon?: ReactNode;

  fullWidth?: boolean;
  className?: string;
  "aria-label"?: string;
};

/*
 * The shared Button is a native <button>. Dashboard navigation must stay
 * semantic, so this is the Link counterpart using the same visual language.
 */
const variantClasses: Record<
  DashboardLinkVariant,
  string
> = {
  primary:
    "border border-transparent bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-700",

  secondary:
    "border border-line bg-surface text-ink-soft shadow-sm hover:bg-surface-muted hover:text-ink active:bg-surface-strong",

  ghost:
    "border border-transparent text-subtle hover:bg-surface-strong hover:text-ink active:bg-surface-strong",
};

const sizeClasses: Record<
  DashboardLinkSize,
  string
> = {
  sm: "h-8 rounded-lg px-3 text-xs",
  md: "h-10 rounded-control px-4 text-sm",
};

export default function DashboardLink({
  to,
  children,
  variant = "primary",
  size = "md",
  leftIcon,
  rightIcon,
  fullWidth = false,
  className,
  "aria-label": ariaLabel,
}: DashboardLinkProps) {
  return (
    <Link
      to={to}
      aria-label={ariaLabel}
      className={clsx(
        "inline-flex shrink-0 items-center justify-center gap-2 font-semibold transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2",
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && "w-full",
        className,
      )}
    >
      {leftIcon && (
        <span
          aria-hidden="true"
          className="inline-flex shrink-0"
        >
          {leftIcon}
        </span>
      )}

      {children}

      {rightIcon && (
        <span
          aria-hidden="true"
          className="inline-flex shrink-0"
        >
          {rightIcon}
        </span>
      )}
    </Link>
  );
}
