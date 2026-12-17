import {
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  FileText,
  Image,
  Smartphone,
} from "lucide-react";

import { useModel } from "@/hooks/useModel";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  Badge,
  Button,
  ErrorState,
  Skeleton,
} from "@/components/ui";

import PageHeader from "../components/PageHeader";
import WorkspaceCard from "../components/WorkspaceCard";

export default function PhoneEditorPage() {
  const navigate = useNavigate();

  const { modelId = "new" } = useParams();

  const [searchParams] = useSearchParams();

  const brandId = Number(searchParams.get("brand"));

  const isNewModel = modelId === "new";

  const {
    data: model,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useModel(
    isNewModel ? undefined : Number(modelId),
  );

  const phoneBasePath = "/admin/products/phones";

  const modelName = isNewModel
    ? "New phone model"
    : model?.name ?? "Phone model";

  const modelDescription = isNewModel
    ? "Create a phone model and complete its catalog content."
    : `Manage ${model?.name ?? "this phone"} and its catalog content.`;

  const backPath = brandId
    ? `${phoneBasePath}/models?brand=${brandId}`
    : `${phoneBasePath}/models`;

  const workspaceCards = [
    {
      title: "Basic information",
      description:
        "Name, slug, colors and variants.",
      status:
        model?.name ? ("complete" as const) : ("pending" as const),
      icon: <Smartphone size={18} />,
      path: `${phoneBasePath}/basic-info/${modelId}?brand=${brandId}`,
    },
    {
      title: "Specifications",
      description:
        "Import, organize and save structured specification sections.",
      status:
        model?.hasSpecifications
          ? ("complete" as const)
          : ("pending" as const),
      icon: <FileText size={18} />,
      path: `${phoneBasePath}/spec-organizer/${modelId}?brand=${brandId}`,
    },
    {
      title: "Card image",
      description:
        "Upload, replace or remove the single identification image.",
      status:
        model?.hasCardImage
          ? ("complete" as const)
          : ("pending" as const),
      icon: <Image size={18} />,
      path: `${phoneBasePath}/card-image/${modelId}?brand=${brandId}`,
    },
  ];

  const image = cloudinaryUrl(model?.image);

  if (isLoading && !isNewModel) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-96" />
        <Skeleton className="h-44 w-full rounded-card" />
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }).map(
            (_, index) => (
              <Skeleton
                key={index}
                className="h-40 w-full rounded-card"
              />
            ),
          )}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Model workspace"
          description="Manage the model and its catalog content."
          onBack={() => navigate(backPath)}
        />

        <ErrorState
          title="Could not load this phone model"
          description={getApiErrorMessage(
            error,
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
    <div className="space-y-6">
      <PageHeader
        eyebrow={isNewModel ? "New model" : "Model workspace"}
        title={modelName}
        description={modelDescription}
        onBack={() => navigate(backPath)}
        actions={
          !isNewModel && model ? (
            <Button
              variant="secondary"
              onClick={() =>
                navigate(
                  `${phoneBasePath}/basic-info/${modelId}?brand=${brandId}`,
                )
              }
            >
              Edit basic info
            </Button>
          ) : undefined
        }
      />

      {model && (
        <div className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5 shadow-card sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface-muted">
            {image ? (
              <img
                src={image}
                alt=""
                className="h-full w-full object-contain p-2"
              />
            ) : (
              <Smartphone
                size={28}
                className="text-faint"
              />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                {model.name}
              </h2>

              <Badge
                variant={
                  model.hasSpecifications &&
                  model.hasCardImage
                    ? "success"
                    : "warning"
                }
              >
                {model.hasSpecifications &&
                model.hasCardImage
                  ? "Content ready"
                  : "Needs content"}
              </Badge>
            </div>

            <p className="mt-1 text-sm text-subtle">
              {model.brand} · /{model.slug}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="outline">
                {model.colors.length}{" "}
                {model.colors.length === 1
                  ? "color"
                  : "colors"}
              </Badge>

              <Badge variant="outline">
                {model.variants.length}{" "}
                {model.variants.length === 1
                  ? "variant"
                  : "variants"}
              </Badge>
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink">
              Model content
            </h2>
            <p className="mt-1 text-sm text-subtle">
              Complete each workspace to build a fully
              published model record.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {workspaceCards.map((card) => (
            <WorkspaceCard
              key={card.title}
              title={card.title}
              description={card.description}
              status={card.status}
              icon={card.icon}
              onClick={() => navigate(card.path)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
