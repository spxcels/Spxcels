import type {
  ReactNode,
} from "react";
import type { LucideIcon } from "lucide-react";

type DashboardEmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
};

export default function DashboardEmptyState({
  icon: Icon,
  title,
  description,
  action,
}: DashboardEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <span
        aria-hidden="true"
        className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"
      >
        <Icon size={20} />
      </span>

      <h3 className="mt-3 text-sm font-semibold text-ink">
        {title}
      </h3>

      <p className="mt-1 max-w-sm text-xs leading-5 text-subtle">
        {description}
      </p>

      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
