import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

type PageHeaderProps = {
  title: string;
  description: string;
  onBack: () => void;
  actions?: ReactNode;
  eyebrow?: string;
};

export default function PageHeader({
  title,
  description,
  onBack,
  actions,
  eyebrow,
}: PageHeaderProps) {
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-subtle transition hover:text-brand-600"
      >
        <ArrowLeft size={15} />
        Back
      </button>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              {eyebrow}
            </p>
          )}

          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]">
            {title}
          </h1>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-subtle">
            {description}
          </p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
