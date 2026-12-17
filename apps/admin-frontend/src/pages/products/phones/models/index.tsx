import { useMemo, useState } from "react";
import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  MinusCircle,
  Plus,
  SearchX,
  Smartphone,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { useBrands } from "@/hooks/useBrands";
import { useModels } from "@/hooks/useModels";
import { useDeleteModel } from "@/hooks/useDeleteModel";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { getApiErrorMessage } from "@/lib/api-error";
import type { PhoneModel } from "@/api/models";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  Select,
  Skeleton,
  Table,
} from "@/components/ui";

import DeleteModelModal from "./components/DeleteModelModal";
import StartModelModal from "./components/StartModelModal";

type CoverageFilter =
  | "all"
  | "complete"
  | "needs-specs"
  | "needs-image";

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function ModelIdentity({
  model,
}: {
  model: PhoneModel;
}) {
  const image = cloudinaryUrl(model.image);

  return (
    <div className="flex items-center gap-3">
      {image ? (
        <img
          src={image}
          alt=""
          className="h-10 w-10 rounded-xl border border-line bg-surface-muted object-contain p-1"
        />
      ) : (
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Smartphone size={17} />
        </span>
      )}

      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">
          {model.name}
        </p>
        <p className="truncate text-xs text-faint">
          /{model.slug}
        </p>
      </div>
    </div>
  );
}

function CoverageBadges({
  model,
}: {
  model: PhoneModel;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge
        variant={
          model.hasSpecifications
            ? "success"
            : "default"
        }
      >
        {model.hasSpecifications ? (
          <CheckCircle2 size={12} />
        ) : (
          <MinusCircle size={12} />
        )}
        Specs
      </Badge>

      <Badge
        variant={
          model.hasCardImage ? "success" : "default"
        }
      >
        {model.hasCardImage ? (
          <CheckCircle2 size={12} />
        ) : (
          <MinusCircle size={12} />
        )}
        Image
      </Badge>
    </div>
  );
}

export default function ModelsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] =
    useSearchParams();

  const brandFilter =
    searchParams.get("brand") ?? "all";

  const rawBrandId = Number(brandFilter);

  const brandId =
    brandFilter === "all" || !Number.isFinite(rawBrandId)
      ? undefined
      : rawBrandId;

  const [search, setSearch] = useState("");
  const [coverageFilter, setCoverageFilter] =
    useState<CoverageFilter>("all");
  const [startOpen, setStartOpen] = useState(
    () => searchParams.get("new") === "1",
  );
  const [deleteTarget, setDeleteTarget] =
    useState<PhoneModel | null>(null);

  // The dashboard's "New model" action lands here with ?new=1.
  // Keep the brand chooser in sync with that entry point, then clean
  // the flag when the dialog closes so a refresh does not reopen it.
  const closeStartModal = () => {
    setStartOpen(false);

    if (searchParams.get("new") === "1") {
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      setSearchParams(next, { replace: true });
    }
  };

  const {
    data: brands = [],
    isLoading: brandsLoading,
  } = useBrands();

  const {
    data: models = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useModels(brandId);

  const deleteModel = useDeleteModel();

  const selectedBrand = brands.find(
    (brand) => brand.id === brandId,
  );

  const filteredModels = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return models.filter((model) => {
      const matchesSearch =
        !keyword ||
        [
          model.name,
          model.slug,
          model.brand,
        ].some((value) =>
          value.toLowerCase().includes(keyword),
        );

      const matchesCoverage =
        coverageFilter === "all" ||
        (coverageFilter === "complete" &&
          model.hasSpecifications &&
          model.hasCardImage) ||
        (coverageFilter === "needs-specs" &&
          !model.hasSpecifications) ||
        (coverageFilter === "needs-image" &&
          !model.hasCardImage);

      return matchesSearch && matchesCoverage;
    });
  }, [models, search, coverageFilter]);

  const hasFilters =
    search.trim() !== "" ||
    coverageFilter !== "all" ||
    brandFilter !== "all";

  const specsReady = models.filter(
    (model) => model.hasSpecifications,
  ).length;

  const imagesReady = models.filter(
    (model) => model.hasCardImage,
  ).length;

  const updateBrandFilter = (value: string) => {
    const next = new URLSearchParams(searchParams);

    if (value === "all") {
      next.delete("brand");
    } else {
      next.set("brand", value);
    }

    setSearchParams(next, { replace: true });
  };

  const openCreateModel = () => {
    if (selectedBrand) {
      navigate(
        `/admin/products/phones/basic-info/new?brand=${selectedBrand.id}`,
      );
      return;
    }

    setStartOpen(true);
  };

  const openModel = (model: PhoneModel) => {
    navigate(
      `/admin/products/phones/editor/${model.id}?brand=${model.brandId}`,
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalog"
        title={
          selectedBrand
            ? `${selectedBrand.name} models`
            : "Phone models"
        }
        description={
          selectedBrand
            ? `Browse the models in ${selectedBrand.name} and review their catalog content.`
            : "Browse every phone model, filter by brand or content coverage, and open a model workspace."
        }
        actions={
          <Button
            leftIcon={<Plus size={16} />}
            onClick={openCreateModel}
          >
            New model
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Models in view",
            value: models.length,
            hint: selectedBrand
              ? selectedBrand.name
              : "All brands",
          },
          {
            label: "Specifications ready",
            value: specsReady,
            hint: "Models with saved specs",
          },
          {
            label: "Card images ready",
            value: imagesReady,
            hint: "Models with an image",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-card border border-line bg-surface px-4 py-3.5 shadow-card"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">
              {item.label}
            </p>
            <div className="mt-1 flex items-end justify-between gap-3">
              <p className="text-2xl font-semibold tracking-tight text-ink">
                {isLoading || isError ? "—" : item.value}
              </p>
              <p className="pb-0.5 text-xs text-faint">
                {item.hint}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-card border border-line bg-surface p-4 shadow-card">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,1fr)]">
          <SearchInput
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            onClear={() => setSearch("")}
            placeholder="Search models or brands..."
            aria-label="Search phone models"
          />

          <Select
            id="model-brand-filter"
            aria-label="Filter by brand"
            value={brandFilter}
            onChange={(event) =>
              updateBrandFilter(event.target.value)
            }
            options={[
              {
                label: brandsLoading
                  ? "Loading brands..."
                  : "All brands",
                value: "all",
              },
              ...brands.map((brand) => ({
                label: brand.name,
                value: String(brand.id),
              })),
            ]}
          />

          <Select
            id="model-coverage-filter"
            aria-label="Filter by content coverage"
            value={coverageFilter}
            onChange={(event) =>
              setCoverageFilter(
                event.target.value as CoverageFilter,
              )
            }
            options={[
              {
                label: "All coverage",
                value: "all",
              },
              {
                label: "Fully complete",
                value: "complete",
              },
              {
                label: "Needs specs",
                value: "needs-specs",
              },
              {
                label: "Needs image",
                value: "needs-image",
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
                setCoverageFilter("all");
                setSearchParams({}, { replace: true });
              }}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
          <div className="border-b border-line bg-surface-muted px-5 py-3">
            <Skeleton className="h-3 w-40" />
          </div>

          <div className="divide-y divide-line">
            {Array.from({ length: 6 }).map(
              (_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 px-5 py-4"
                >
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
              ),
            )}
          </div>
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load phone models"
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
          icon={<Smartphone size={28} />}
          title={
            selectedBrand
              ? `No models in ${selectedBrand.name}`
              : "No phone models yet"
          }
          description={
            selectedBrand
              ? "Add the first model for this brand to start building its catalog content."
              : "Choose a brand and create the first phone model in your catalog."
          }
          action={
            <Button
              leftIcon={<Plus size={16} />}
              onClick={openCreateModel}
            >
              New model
            </Button>
          }
        />
      ) : filteredModels.length === 0 ? (
        <EmptyState
          icon={<SearchX size={28} />}
          title="No models match these filters"
          description="Try a different search term, brand, status or coverage filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch("");
                setCoverageFilter("all");
                setSearchParams({}, { replace: true });
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <Table.Head>
                <Table.Row hover={false}>
                  <Table.HeaderCell>
                    Model
                  </Table.HeaderCell>
                  <Table.HeaderCell>
                    Brand
                  </Table.HeaderCell>
                  <Table.HeaderCell>
                    Content
                  </Table.HeaderCell>
                  <Table.HeaderCell>
                    Updated
                  </Table.HeaderCell>
                  <Table.HeaderCell align="right">
                    Actions
                  </Table.HeaderCell>
                </Table.Row>
              </Table.Head>

              <Table.Body>
                {filteredModels.map((model) => (
                  <Table.Row key={model.id}>
                    <Table.Cell>
                      <ModelIdentity model={model} />
                    </Table.Cell>

                    <Table.Cell>
                      <span className="text-sm text-ink-soft">
                        {model.brand}
                      </span>
                    </Table.Cell>

                    <Table.Cell>
                      <CoverageBadges model={model} />
                    </Table.Cell>

                    <Table.Cell>
                      <span className="text-xs text-subtle">
                        {formatDate(model.updatedAt)}
                      </span>
                    </Table.Cell>

                    <Table.Cell align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            openModel(model)
                          }
                          rightIcon={
                            <ArrowRight size={14} />
                          }
                        >
                          Manage
                        </Button>

                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget(model)
                          }
                          title="Delete model"
                          aria-label={`Delete ${model.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-faint transition hover:bg-negative-50 hover:text-negative-600"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          </div>

          <div className="grid gap-3 md:hidden">
            {filteredModels.map((model) => (
              <div
                key={model.id}
                className="rounded-card border border-line bg-surface p-4 shadow-card"
              >
                <ModelIdentity model={model} />

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                  <CoverageBadges model={model} />

                  <span className="text-[11px] text-faint">
                    {formatDate(model.updatedAt)}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex-1 justify-between"
                    onClick={() => openModel(model)}
                    rightIcon={<ArrowRight size={14} />}
                  >
                    Manage model
                  </Button>

                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget(model)
                    }
                    title="Delete model"
                    aria-label={`Delete ${model.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-faint transition hover:bg-negative-50 hover:text-negative-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {startOpen && (
        <StartModelModal
          brands={brands}
          onClose={closeStartModal}
          onSelectBrand={(id) => {
            setStartOpen(false);
            navigate(
              `/admin/products/phones/basic-info/new?brand=${id}`,
            );
          }}
          onCreateBrand={() => {
            setStartOpen(false);
            navigate(
              "/admin/products/phones?new=1",
            );
          }}
        />
      )}

      {deleteTarget && (
        <DeleteModelModal
          key={deleteTarget.id}
          model={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={async () => {
            await deleteModel.mutateAsync(
              deleteTarget.id,
            );

            toast.success(
              `"${deleteTarget.name}" deleted.`,
            );
          }}
        />
      )}
    </div>
  );
}
