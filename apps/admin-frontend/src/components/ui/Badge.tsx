import type { ReactNode } from "react";
import clsx from "clsx";

type BadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "purple"
  | "outline";

type BadgeProps = {
  children: ReactNode;

  variant?: BadgeVariant;

  className?: string;

  title?: string;
};

const variants: Record<BadgeVariant, string> = {
  default:
    "border-slate-200 bg-slate-100 text-slate-600",

  success:
    "border-emerald-200 bg-emerald-50 text-emerald-700",

  warning:
    "border-amber-200 bg-amber-50 text-amber-700",

  danger:
    "border-red-200 bg-red-50 text-red-700",

  info:
    "border-sky-200 bg-sky-50 text-sky-700",

  purple:
    "border-indigo-200 bg-indigo-50 text-indigo-700",

  outline:
    "border-slate-200 bg-white text-slate-600",
};

export default function Badge({
  children,
  variant = "default",
  className,
  title,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-none",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
