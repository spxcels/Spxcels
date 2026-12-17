import { useState } from "react";
import {
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { toast } from "sonner";

import type { PhoneModel } from "@/api/models";
import { useBrand } from "@/hooks/useBrand";
import { useModel } from "@/hooks/useModel";
import { useCreateModel } from "@/hooks/useCreateModel";
import { useUpdateModel } from "@/hooks/useUpdateModel";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  ErrorState,
  Skeleton,
} from "@/components/ui";

import PageHeader from "../components/PageHeader";

import BasicInfoForm from "./components/BasicInfoForm";
import SaveBar from "./components/SaveBar";

type BasicInfoEditorProps = {
  model?: PhoneModel;
  isNewModel: boolean;
  modelId: string;
  brandId: number;
  brandName?: string;
  backPath: string;
};

function BasicInfoEditor({
  model,
  isNewModel,
  modelId,
  brandId,
  brandName,
  backPath,
}: BasicInfoEditorProps) {
  const navigate = useNavigate();

  const createModel = useCreateModel();
  const updateModel = useUpdateModel();

  const [name, setName] = useState(model?.name ?? "");
  const [slug, setSlug] = useState(model?.slug ?? "");
  const [newColor, setNewColor] = useState("");
  const [newVariant, setNewVariant] = useState("");
  const [colors, setColors] = useState<string[]>(
    model?.colors ?? [],
  );
  const [variants, setVariants] = useState<string[]>(
    model?.variants ?? [],
  );

  const handleNameChange = (value: string) => {
    setName(value);

    if (isNewModel) {
      setSlug(
        value
          .toLowerCase()
          .trim()
          .replace(/\s+/g, "-"),
      );
    }
  };

  const addColor = () => {
    if (!newColor.trim()) {
      return;
    }

    setColors((prev) => [...prev, newColor.trim()]);
    setNewColor("");
  };

  const addVariant = () => {
    if (!newVariant.trim()) {
      return;
    }

    setVariants((prev) => [...prev, newVariant.trim()]);
    setNewVariant("");
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Phone name is required.");
      return;
    }

    if (!slug.trim()) {
      toast.error("Slug is required.");
      return;
    }

    if (isNewModel && !brandId) {
      toast.error(
        "Choose a brand before creating a phone model.",
      );
      return;
    }

    if (createModel.isPending || updateModel.isPending) {
      return;
    }

    try {
      if (isNewModel) {
        const created = await createModel.mutateAsync({
          name,
          slug,
          brandId,
          colors,
          variants,
        });

        toast.success(
          "Phone model created successfully.",
        );

        navigate(
          `/admin/products/phones/editor/${created.id}?brand=${brandId}`,
        );

        return;
      }

      await updateModel.mutateAsync({
        id: Number(modelId),
        data: {
          name,
          slug,
          colors,
          variants,
        },
      });

      toast.success(
        "Phone model updated successfully.",
      );
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Failed to save phone model.",
        ),
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          isNewModel ? "New model" : "Model workspace"
        }
        title={
          isNewModel
            ? brandName
              ? `New ${brandName} model`
              : "New phone model"
            : "Basic information"
        }
        description="Manage phone identity and general information."
        onBack={() => navigate(backPath)}
        actions={
          !isNewModel && model ? (
            <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-subtle">
              {model.brand}
            </span>
          ) : undefined
        }
      />

      <BasicInfoForm
        name={name}
        slug={slug}
        newColor={newColor}
        newVariant={newVariant}
        colors={colors}
        variants={variants}
        onNameChange={handleNameChange}
        onSlugChange={setSlug}
        onNewColorChange={setNewColor}
        onNewVariantChange={setNewVariant}
        onAddColor={addColor}
        onAddVariant={addVariant}
        onRemoveColor={(color) =>
          setColors((prev) =>
            prev.filter((value) => value !== color),
          )
        }
        onRemoveVariant={(variant) =>
          setVariants((prev) =>
            prev.filter(
              (value) => value !== variant,
            ),
          )
        }
        phonePlaceholder={
          brandName
            ? `${brandName} model`
            : "Phone model"
        }
      />

      <SaveBar
        loading={
          createModel.isPending ||
          updateModel.isPending
        }
        label={
          isNewModel ? "Create phone model" : undefined
        }
        onSave={() => {
          void handleSave();
        }}
      />
    </div>
  );
}

export default function BasicInfoPage() {
  const navigate = useNavigate();

  const { modelId = "new" } = useParams();

  const isNewModel = modelId === "new";

  const [searchParams] = useSearchParams();

  const brandId = Number(searchParams.get("brand"));

  const { data: brand } = useBrand(brandId);

  const {
    data: model,
    isLoading: modelLoading,
    isError: modelError,
    error: modelErrorValue,
    refetch,
    isFetching,
  } = useModel(
    !isNewModel ? Number(modelId) : undefined,
  );

  const backPath = isNewModel
    ? brandId
      ? `/admin/products/phones/models?brand=${brandId}`
      : "/admin/products/phones/models"
    : `/admin/products/phones/editor/${modelId}?brand=${brandId}`;

  if (!isNewModel && modelLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-80" />
        <Skeleton className="h-[420px] w-full rounded-card" />
      </div>
    );
  }

  if (!isNewModel && modelError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Basic information"
          description="Manage the phone model identity and variants."
          onBack={() => navigate(backPath)}
        />

        <ErrorState
          title="Could not load this model"
          description={getApiErrorMessage(
            modelErrorValue,
            "The model may have been deleted or is temporarily unavailable.",
          )}
          onRetry={() => {
            void refetch();
          }}
          retrying={isFetching}
        />
      </div>
    );
  }

  return (
    <BasicInfoEditor
      key={model?.id ?? "new"}
      model={model}
      isNewModel={isNewModel}
      modelId={modelId}
      brandId={brandId}
      brandName={brand?.name}
      backPath={backPath}
    />
  );
}
