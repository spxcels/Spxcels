import { useEffect, useMemo, useState } from "react";
import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  Building2,
  Plus,
  SearchX,
} from "lucide-react";
import { toast } from "sonner";

import type { Brand } from "@/api/brands";
import { getApiErrorMessage } from "@/lib/api-error";
import { useBrands } from "@/hooks/useBrands";
import { useCreateBrand } from "@/hooks/useCreateBrand";
import { useUpdateBrand } from "@/hooks/useUpdateBrand";
import { useDeleteBrand } from "@/hooks/useDeleteBrand";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  Skeleton,
} from "@/components/ui";

import BrandGrid from "./components/BrandGrid";
import BrandFormModal from "./components/BrandFormModal";
import DeleteBrandModal from "./components/DeleteBrandModal";

function BrandGridSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
    >
      <span className="sr-only">Loading brands...</span>

      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="rounded-card border border-line bg-surface p-5 shadow-card"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>

          <div className="mt-5 flex gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>

          <div className="mt-5 space-y-2 border-t border-line pt-4">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>

          <Skeleton className="mt-5 h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

export default function BrandsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] =
    useSearchParams();

  const [brandSearch, setBrandSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(
    () => searchParams.get("new") === "1",
  );
  const [editingBrand, setEditingBrand] =
    useState<Brand | null>(null);
  const [deletingBrand, setDeletingBrand] =
    useState<Brand | null>(null);

  const createBrand = useCreateBrand();
  const updateBrand = useUpdateBrand();
  const deleteBrand = useDeleteBrand();

  const {
    data: brands = [],
    error,
    isError,
    isLoading,
    isFetching,
    refetch,
  } = useBrands();

  useEffect(() => {
    if (searchParams.get("new") !== "1") {
      return;
    }

    const next = new URLSearchParams(searchParams);
    next.delete("new");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const filteredBrands = useMemo(() => {
    const keyword = brandSearch.trim().toLowerCase();

    if (!keyword) {
      return brands;
    }

    return brands.filter((brand) =>
      [
        brand.name,
        brand.slug,
        brand.gsmarenaSlug ?? "",
        brand.specsSource ?? "",
        brand.mediaSource ?? "",
      ].some((value) =>
        value.toLowerCase().includes(keyword),
      ),
    );
  }, [brands, brandSearch]);

  const hasSearch = brandSearch.trim() !== "";

  const totalModels = brands.reduce(
    (total, brand) => total + brand.modelCount,
    0,
  );

  const deletingBrandId = deleteBrand.isPending
    ? (deleteBrand.variables ?? null)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalog"
        title="Brands"
        description="Manage the manufacturers in your phone catalog, their model counts and source metadata."
        actions={
          <Button
            leftIcon={<Plus size={16} />}
            onClick={() => setCreateOpen(true)}
          >
            New brand
          </Button>
        }
      />

      {!isLoading && !isError && brands.length > 0 && (
        <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
          <div className="w-full lg:max-w-md">
            <SearchInput
              value={brandSearch}
              onChange={(event) =>
                setBrandSearch(event.target.value)
              }
              onClear={() => setBrandSearch("")}
              placeholder="Search brands, slugs or sources..."
              aria-label="Search brands"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">
              {brands.length}{" "}
              {brands.length === 1 ? "brand" : "brands"}
            </Badge>

            <Badge variant="outline">
              {totalModels}{" "}
              {totalModels === 1 ? "model" : "models"}
            </Badge>

            {hasSearch && (
              <Badge variant="purple">
                {filteredBrands.length} shown
              </Badge>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <BrandGridSkeleton />
      ) : isError ? (
        <ErrorState
          title="Could not load phone brands"
          description={getApiErrorMessage(
            error,
            "An unexpected error occurred while loading brands.",
          )}
          onRetry={() => {
            void refetch();
          }}
          retrying={isFetching}
        />
      ) : brands.length === 0 ? (
        <EmptyState
          icon={<Building2 size={28} />}
          title="No phone brands yet"
          description="Create your first brand, then add phone models and content underneath it."
          action={
            <Button
              leftIcon={<Plus size={16} />}
              onClick={() => setCreateOpen(true)}
            >
              Create first brand
            </Button>
          }
        />
      ) : filteredBrands.length === 0 ? (
        <EmptyState
          icon={<SearchX size={28} />}
          title="No matching brands"
          description={`No brands match "${brandSearch.trim()}". Try a different name, slug or source value.`}
          action={
            <Button
              variant="secondary"
              onClick={() => setBrandSearch("")}
            >
              Clear search
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          <BrandGrid
            brands={filteredBrands}
            deletingBrandId={deletingBrandId}
            onOpenBrand={(brandId) =>
              navigate(
                `/admin/products/phones/models?brand=${brandId}`,
              )
            }
            onEditBrand={(brand) =>
              setEditingBrand(brand)
            }
            onDeleteBrand={(brand) =>
              setDeletingBrand(brand)
            }
          />

          {hasSearch && (
            <p className="text-xs text-faint">
              Showing {filteredBrands.length} of{" "}
              {brands.length} brands.
            </p>
          )}
        </div>
      )}

      {createOpen && (
        <BrandFormModal
          mode="create"
          existingBrands={brands}
          onClose={() => setCreateOpen(false)}
          onCreate={async (payload) => {
            await createBrand.mutateAsync(payload);

            toast.success(
              "Brand created successfully.",
            );
          }}
        />
      )}

      {editingBrand && (
        <BrandFormModal
          key={editingBrand.id}
          mode="edit"
          brand={editingBrand}
          existingBrands={brands}
          onClose={() => setEditingBrand(null)}
          onUpdate={async (payload) => {
            await updateBrand.mutateAsync({
              id: editingBrand.id,
              payload,
            });

            toast.success(
              "Brand updated successfully.",
            );
          }}
        />
      )}

      {deletingBrand && (
        <DeleteBrandModal
          key={deletingBrand.id}
          brand={deletingBrand}
          onClose={() => setDeletingBrand(null)}
          onConfirm={async () => {
            await deleteBrand.mutateAsync(
              deletingBrand.id,
            );

            toast.success(
              `"${deletingBrand.name}" deleted.`,
            );
          }}
        />
      )}
    </div>
  );
}
