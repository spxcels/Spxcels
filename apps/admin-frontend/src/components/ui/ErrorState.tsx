import clsx from "clsx";
import {
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

import Button from "./Button";

type ErrorStateProps = {
  title?: string;
  description: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
};

export default function ErrorState({
  title = "Something went wrong",
  description,
  onRetry,
  retrying = false,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={clsx(
        "flex flex-col gap-5 rounded-card border border-negative-100 bg-negative-50/70 p-6 sm:flex-row sm:items-start sm:justify-between sm:p-8",
        className,
      )}
    >
      <div className="flex gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-negative-600 shadow-sm">
          <AlertTriangle size={20} />
        </div>

        <div>
          <h2 className="text-base font-semibold text-negative-700">
            {title}
          </h2>

          <p className="mt-1 whitespace-pre-line text-sm leading-6 text-red-700/80">
            {description}
          </p>
        </div>
      </div>

      {onRetry && (
        <Button
          variant="secondary"
          className="self-start"
          onClick={onRetry}
          disabled={retrying}
          loading={retrying}
          leftIcon={<RefreshCw size={15} />}
        >
          Try again
        </Button>
      )}
    </div>
  );
}
