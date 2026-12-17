import type { ReactNode } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
} from "lucide-react";

type WorkspaceCardProps = {
  title: string;
  description: string;
  status?: "complete" | "pending";
  icon?: ReactNode;
  onClick: () => void;
};

export default function WorkspaceCard({
  title,
  description,
  status = "pending",
  icon,
  onClick,
}: WorkspaceCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex h-full flex-col rounded-card border border-line bg-surface p-5 text-left shadow-card transition hover:border-line-strong hover:shadow-card-hover"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          {icon}
        </span>

        <ArrowRight
          size={17}
          className="text-faint transition group-hover:translate-x-0.5 group-hover:text-brand-600"
        />
      </div>

      <h2 className="mt-4 text-[15px] font-semibold tracking-tight text-ink">
        {title}
      </h2>

      <p className="mt-1.5 flex-1 text-xs leading-5 text-subtle">
        {description}
      </p>

      <div className="mt-4 flex items-center gap-1.5 border-t border-line pt-3">
        {status === "complete" ? (
          <>
            <CheckCircle2
              size={14}
              className="text-emerald-600"
            />

            <span className="text-xs font-semibold text-emerald-700">
              Complete
            </span>
          </>
        ) : (
          <>
            <Clock3
              size={14}
              className="text-amber-600"
            />

            <span className="text-xs font-semibold text-amber-700">
              Pending
            </span>
          </>
        )}
      </div>
    </button>
  );
}
