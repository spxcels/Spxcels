import {
  ArrowRight,
  Building2,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";

import {
  Badge,
  Button,
} from "@/components/ui";

type BrandCardProps = {
  name: string;
  slug: string;
  modelCount: number;
  models: string[];
  gsmarenaSlug: string | null;
  specsSource: string | null;
  mediaSource: string | null;
  deleting: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function BrandCard({
  name,
  slug,
  modelCount,
  models,
  gsmarenaSlug,
  specsSource,
  mediaSource,
  deleting,
  onOpen,
  onEdit,
  onDelete,
}: BrandCardProps) {
  return (
    <article className="group flex h-full flex-col rounded-card border border-line bg-surface p-5 shadow-card transition hover:border-line-strong hover:shadow-card-hover">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-semibold text-brand-700 ring-1 ring-brand-100">
            {initials(name) || (
              <Building2 size={18} />
            )}
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-ink">
              {name}
            </h2>

            <p className="truncate text-xs text-faint">
              /{slug}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onEdit}
            disabled={deleting}
            title="Edit brand"
            aria-label={`Edit ${name}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-faint transition hover:bg-brand-50 hover:text-brand-700 disabled:pointer-events-none disabled:opacity-40"
          >
            <Pencil size={15} />
          </button>

          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            title="Delete brand"
            aria-label={`Delete ${name}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-faint transition hover:bg-negative-50 hover:text-negative-600 disabled:pointer-events-none disabled:opacity-40"
          >
            {deleting ? (
              <Loader2
                size={15}
                className="animate-spin"
              />
            ) : (
              <Trash2 size={15} />
            )}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <Badge variant="purple">
          {modelCount}{" "}
          {modelCount === 1 ? "model" : "models"}
        </Badge>

        {gsmarenaSlug && (
          <Badge
            variant="outline"
            className="max-w-full truncate"
            title={`GSMArena slug: ${gsmarenaSlug}`}
          >
            GSMArena
          </Badge>
        )}

        {specsSource && (
          <Badge
            variant="outline"
            className="max-w-full truncate"
            title={`Specs source: ${specsSource}`}
          >
            Specs · {specsSource}
          </Badge>
        )}

        {mediaSource && (
          <Badge
            variant="outline"
            className="max-w-full truncate"
            title={`Media source: ${mediaSource}`}
          >
            Media · {mediaSource}
          </Badge>
        )}
      </div>

      <div className="mt-5 flex-1 border-t border-line pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">
          Models
        </p>

        {models.length > 0 ? (
          <div className="mt-2.5 space-y-1.5">
            {models.slice(0, 3).map((model) => (
              <div
                key={model}
                className="flex items-center gap-2 rounded-lg bg-surface-muted px-2.5 py-2 text-xs text-ink-soft"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
                <span className="truncate">{model}</span>
              </div>
            ))}

            {models.length > 3 && (
              <p className="px-2.5 pt-1 text-[11px] text-faint">
                +{models.length - 3} more
              </p>
            )}
          </div>
        ) : (
          <p className="mt-2 text-xs text-faint">
            No models have been added to this brand.
          </p>
        )}
      </div>

      <Button
        variant="secondary"
        fullWidth
        className="mt-5 justify-between"
        onClick={onOpen}
        rightIcon={
          <ArrowRight
            size={16}
            className="text-faint transition group-hover:translate-x-0.5 group-hover:text-brand-600"
          />
        }
      >
        View models
      </Button>
    </article>
  );
}
