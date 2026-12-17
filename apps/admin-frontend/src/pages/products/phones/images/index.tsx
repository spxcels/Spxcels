import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ImageOff,
  Images,
  SearchX,
} from "lucide-react";

import { useBrands } from "@/hooks/useBrands";
import { useModels } from "@/hooks/useModels";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  Select,
  Skeleton,
} from "@/components/ui";

type ImageFilter =
  | "all"
  | "ready"
  | "missing";

export default function PhoneImagesPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] =
    useState("all");
  const [imageFilter, setImageFilter] =
    useState<ImageFilter>("all");

  const {
    data: brands = [],
  } = useBrands();

  const {
    data: models = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useModels();

  const readyModels = models.filter(
    (model) => model.hasCardImage,
  );

  const filteredModels = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return models.filter((model) => {
      const matchesSearch =
        !keyword ||
        [model.name, model.brand, model.slug].some(
          (value) =>
            value.toLowerCase().includes(keyword),
        );

      const matchesBrand =
        brandFilter === "all" ||
        model.brandId === Number(brandFilter);

      const matchesImage =
        imageFilter === "all" ||
        (imageFilter === "ready" &&
          model.hasCardImage) ||
        (imageFilter === "missing" &&
          !model.hasCardImage);

      return (
        matchesSearch &&
        matchesBrand &&
        matchesImage
      );
    });
  }, [models, search, brandFilter, imageFilter]);

  const coverage =
    models.length > 0
      ? Math.round(
          (readyModels.length / models.length) * 100,
        )
      : 0;

  const hasFilters =
    search.trim() !== "" ||
    brandFilter !== "all" ||
    imageFilter !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalog"
        title="Phone card images"
        description="One identification image per phone model. Review coverage and open a model to upload, replace or remove its image."
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              navigate(
                "/admin/products/phones/models",
              )
            }
          >
            Browse models
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-card border border-line bg-surface p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">
            Image coverage
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            {isLoading || isError ? "—" : `${coverage}%`}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-strong">
            <div
              className="h-full rounded-full bg-brand-500 transition-[width] duration-500 ease-out"
              style={{ width: `${coverage}%` }}
            />
          </div>
        </div>

        <div className="rounded-card border border-line bg-surface p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">
            Images ready
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            {isLoading || isError
              ? "—"
              : readyModels.length}
          </p>
          <p className="mt-1 text-xs text-faint">
            Models with a card image
          </p>
        </div>

        <div className="rounded-card border border-line bg-surface p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">
            Missing images
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            {isLoading || isError
              ? "—"
              : models.length - readyModels.length}
          </p>
          <p className="mt-1 text-xs text-faint">
            Models that still need an image
          </p>
        </div>
      </div>

      <div className="rounded-card border border-line bg-surface p-4 shadow-card">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)_minmax(0,0.8fr)]">
          <SearchInput
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            onClear={() => setSearch("")}
            placeholder="Search models or brands..."
            aria-label="Search models for images"
          />

          <Select
            id="image-brand-filter"
            aria-label="Filter images by brand"
            value={brandFilter}
            onChange={(event) =>
              setBrandFilter(event.target.value)
            }
            options={[
              { label: "All brands", value: "all" },
              ...brands.map((brand) => ({
                label: brand.name,
                value: String(brand.id),
              })),
            ]}
          />

          <Select
            id="image-coverage-filter"
            aria-label="Filter by image coverage"
            value={imageFilter}
            onChange={(event) =>
              setImageFilter(
                event.target.value as ImageFilter,
              )
            }
            options={[
              {
                label: "All images",
                value: "all",
              },
              {
                label: "Images ready",
                value: "ready",
              },
              {
                label: "Missing images",
                value: "missing",
              },
            ]}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <p className="text-xs text-faint">
            {isLoading
              ? "Loading models…"
              : `Showing ${filteredModels.length} of ${models.length} models`}
          </p>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setBrandFilter("all");
                setImageFilter("all");
              }}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-card border border-line bg-surface shadow-card"
            >
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="mt-3 h-9 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load phone images"
          description={getApiErrorMessage(
            error,
            "An unexpected error occurred while loading models.",
          )}
          onRetry={() => {
            void refetch();
          }}
          retrying={isFetching}
        />
      ) : models.length === 0 ? (
        <EmptyState
          icon={<Images size={28} />}
          title="No models to add images to"
          description="Card images belong to phone models. Add a model first, then upload its image from the model workspace."
          action={
            <Button
              onClick={() =>
                navigate(
                  "/admin/products/phones/models",
                )
              }
            >
              Browse models
            </Button>
          }
        />
      ) : filteredModels.length === 0 ? (
        <EmptyState
          icon={<SearchX size={28} />}
          title="No models match these filters"
          description="Try a different search term, brand or image coverage filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch("");
                setBrandFilter("all");
                setImageFilter("all");
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredModels.map((model) => {
              const image = cloudinaryUrl(model.image);

              return (
                <article
                  key={model.id}
                  className="group overflow-hidden rounded-card border border-line bg-surface shadow-card transition hover:border-line-strong hover:shadow-card-hover"
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center border-b border-line bg-surface-muted p-5">
                    {image ? (
                      <img
                        src={image}
                        alt={`${model.name} card`}
                        className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-faint">
                        <ImageOff size={30} />
                        <p className="text-xs font-medium">
                          No card image
                        </p>
                      </div>
                    )}

                    <div className="absolute left-3 top-3">
                      <Badge
                        variant={
                          model.hasCardImage
                            ? "success"
                            : "warning"
                        }
                      >
                        {model.hasCardImage ? (
                          <CheckCircle2 size={12} />
                        ) : (
                          <ImageOff size={12} />
                        )}
                        {model.hasCardImage
                          ? "Ready"
                          : "Missing"}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-4">
                    <p className="truncate text-sm font-semibold text-ink">
                      {model.name}
                    </p>
                    <p className="mt-0.5 text-xs text-faint">
                      {model.brand}
                    </p>

                    <Button
                      variant="secondary"
                      fullWidth
                      className="mt-4 justify-between"
                      onClick={() =>
                        navigate(
                          `/admin/products/phones/card-image/${model.id}?brand=${model.brandId}`,
                        )
                      }
                      rightIcon={
                        <ArrowRight size={14} />
                      }
                    >
                      {model.hasCardImage
                        ? "Manage image"
                        : "Upload image"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="text-xs text-faint">
            Image uploads use the existing per-model card image
            endpoint. This workspace only reviews coverage.
          </p>
        </>
      )}
    </div>
  );
}
