import type {
  ButtonHTMLAttributes,
  ReactNode,
} from "react";

import clsx from "clsx";
import { Loader2 } from "lucide-react";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "soft"
  | "ghost"
  | "danger";

type ButtonSize =
  | "sm"
  | "md"
  | "lg"
  | "icon";

type ButtonProps =
  ButtonHTMLAttributes<HTMLButtonElement> & {
    children: ReactNode;

    variant?: ButtonVariant;

    size?: ButtonSize;

    loading?: boolean;

    leftIcon?: ReactNode;

    rightIcon?: ReactNode;

    fullWidth?: boolean;
  };

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-700",

  secondary:
    "border border-line bg-surface text-ink-soft shadow-sm hover:bg-surface-muted hover:text-ink active:bg-surface-strong",

  soft:
    "border border-transparent bg-brand-50 text-brand-700 hover:bg-brand-100 active:bg-brand-200",

  ghost:
    "border border-transparent text-subtle hover:bg-surface-strong hover:text-ink active:bg-surface-strong",

  danger:
    "border border-transparent bg-negative-600 text-white shadow-sm hover:bg-negative-700 active:bg-negative-700",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 rounded-lg px-3 text-xs",

  md: "h-10 rounded-control px-4 text-sm",

  lg: "h-11 rounded-control px-5 text-sm",

  icon: "h-10 w-10 rounded-control",
};

export default function Button({
  children,

  variant = "primary",

  size = "md",

  loading = false,

  disabled,

  leftIcon,

  rightIcon,

  fullWidth = false,

  className,

  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={clsx(
        "inline-flex shrink-0 items-center justify-center gap-2 font-semibold transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100",
        "disabled:pointer-events-none disabled:opacity-50",

        variantClasses[variant],

        sizeClasses[size],

        fullWidth && "w-full",

        className,
      )}
    >
      {loading ? (
        <Loader2
          size={16}
          className="animate-spin"
          aria-hidden="true"
        />
      ) : (
        leftIcon
      )}

      {children}

      {!loading && rightIcon}
    </button>
  );
}
