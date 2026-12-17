import {
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui";

type SectionErrorProps = {
  title: string;
  description: string;
  onRetry: () => void;
  retrying?: boolean;
};

export default function SectionError({
  title,
  description,
  onRetry,
  retrying = false,
}: SectionErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-xl border border-negative-100 bg-negative-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex gap-3">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-negative-600 shadow-sm"
        >
          <AlertTriangle size={17} />
        </span>

        <div>
          <p className="text-sm font-semibold text-negative-700">
            {title}
          </p>

          <p className="mt-0.5 whitespace-pre-line text-xs leading-5 text-negative-700">
            {description}
          </p>
        </div>
      </div>

      <Button
        variant="secondary"
        size="sm"
        onClick={onRetry}
        disabled={retrying}
        loading={retrying}
        leftIcon={<RefreshCw size={14} />}
      >
        Retry
      </Button>
    </div>
  );
}
