import type { ReactNode } from "react";
import clsx from "clsx";
import { PackagePlus } from "lucide-react";

import Button from "./Button";

type EmptyStateProps = {
  title?: string;
  description?: string;
  buttonText?: string;
  onAction?: () => void;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
};

export default function EmptyState({
  title = "No phone brands found",
  description = "Start by creating your first brand and adding phone models.",
  buttonText = "New Brand",
  onAction,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={clsx(
        "flex min-h-[340px] flex-col items-center justify-center rounded-card border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center sm:px-10",
        className,
      )}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        {icon ?? <PackagePlus size={28} />}
      </div>

      <h2 className="mt-5 text-xl font-semibold tracking-tight text-ink">
        {title}
      </h2>

      <p className="mt-2 max-w-md text-sm leading-6 text-subtle">
        {description}
      </p>

      {action ? (
        <div className="mt-6">{action}</div>
      ) : (
        onAction && (
          <Button
            className="mt-6"
            onClick={onAction}
          >
            {buttonText}
          </Button>
        )
      )}
    </div>
  );
}
