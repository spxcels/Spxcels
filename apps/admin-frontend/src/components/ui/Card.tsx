import type { ReactNode } from "react";
import clsx from "clsx";

type CardProps = {
  children: ReactNode;

  title?: string;

  description?: string;

  actions?: ReactNode;

  className?: string;

  bodyClassName?: string;
};

export default function Card({
  children,
  title,
  description,
  actions,
  className,
  bodyClassName,
}: CardProps) {
  return (
    <section
      className={clsx(
        "overflow-hidden rounded-card border border-line bg-surface shadow-card",
        className,
      )}
    >
      {(title || description || actions) && (
        <header className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            {title && (
              <h2 className="text-base font-semibold tracking-tight text-ink">
                {title}
              </h2>
            )}

            {description && (
              <p className="mt-1 text-sm leading-6 text-subtle">
                {description}
              </p>
            )}
          </div>

          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </header>
      )}

      <div className={clsx("p-5 sm:p-6", bodyClassName)}>
        {children}
      </div>
    </section>
  );
}
