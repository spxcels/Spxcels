import { useEffect, useRef, useState } from "react";
import {
  useNavigate,
  useParams,
} from "react-router-dom";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  ImageIcon,
  Info,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import ImageDropzone from "./components/ImageDropzone";
import ImagePreview from "./components/ImagePreview";
import UploadActions from "./components/UploadActions";

import { useCardImage } from "@/hooks/useCardImage";
import { useModel } from "@/hooks/useModel";
import { useUploadCardImage } from "@/hooks/useUploadCardImage";
import { useDeleteCardImage } from "@/hooks/useDeleteCardImage";
import { getApiErrorMessage } from "@/lib/api-error";
import PageHeader from "../components/PageHeader";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Modal,
  Skeleton,
} from "@/components/ui";

/**
 * The backend Multer module enforces a 10 MB upload limit.
 * Formats below match the existing uploader accept attribute.
 */
const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE = MAX_FILE_SIZE_MB * 1024 * 1024;

const ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

const ACCEPTED_EXTENSIONS = [
  "png",
  "jpg",
  "jpeg",
  "webp",
];

const ACCEPT_ATTRIBUTE =
  "image/png,image/jpeg,image/webp";

function formatFileSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateImageFile(
  file: File,
): string | null {
  const extension =
    file.name.split(".").pop()?.toLowerCase() ?? "";

  const acceptedType =
    ACCEPTED_TYPES.includes(file.type) ||
    ACCEPTED_EXTENSIONS.includes(extension);

  if (!acceptedType) {
    return "Choose a PNG, JPG or WEBP image.";
  }

  if (file.size > MAX_FILE_SIZE) {
    return `The image must be ${MAX_FILE_SIZE_MB} MB or smaller.`;
  }

  return null;
}

export default function PhoneCardImagePage() {
  const navigate = useNavigate();
  const { modelId } = useParams();

  const phoneModelId = Number(modelId);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] =
    useState<File | null>(null);
  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);
  const [fileError, setFileError] = useState("");
  const [uploadProgress, setUploadProgress] =
    useState(0);
  const [confirmRemoveOpen, setConfirmRemoveOpen] =
    useState(false);

  const { data: model } = useModel(phoneModelId);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useCardImage(phoneModelId);

  const uploadMutation = useUploadCardImage();
  const deleteMutation = useDeleteCardImage();

  const serverImage = data?.cardImage ?? null;

  const imageToDisplay = previewUrl ?? serverImage;

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFile = (file: File) => {
    const validationError =
      validateImageFile(file);

    if (validationError) {
      setFileError(validationError);
      toast.error(validationError);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      return;
    }

    setFileError("");
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSelect = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    handleFile(file);
  };

  const handleSave = async () => {
    if (!selectedFile) {
      return;
    }

    setUploadProgress(0);

    try {
      await uploadMutation.mutateAsync({
        modelId: phoneModelId,
        file: selectedFile,
        onProgress: setUploadProgress,
      });

      toast.success(
        "Card image updated successfully.",
      );

      clearSelectedFile();
    } catch (uploadError) {
      toast.error(
        getApiErrorMessage(
          uploadError,
          "Failed to upload the card image.",
        ),
      );
    } finally {
      setUploadProgress(0);
    }
  };

  const handleRemove = () => {
    if (selectedFile) {
      clearSelectedFile();
      return;
    }

    if (!serverImage) {
      return;
    }

    setConfirmRemoveOpen(true);
  };

  const confirmRemove = async () => {
    try {
      await deleteMutation.mutateAsync(
        phoneModelId,
      );

      toast.success("Card image removed.");
      setConfirmRemoveOpen(false);
    } catch (deleteError) {
      toast.error(
        getApiErrorMessage(
          deleteError,
          "Failed to remove the card image.",
        ),
      );
    }
  };

  const backBrand = model?.brandId;

  const backPath = backBrand
    ? `/admin/products/phones/editor/${modelId}?brand=${backBrand}`
    : `/admin/products/phones/editor/${modelId}`;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-96" />

        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <Skeleton className="h-[520px] w-full rounded-card" />
          <Skeleton className="h-72 w-full rounded-card" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Card image"
          description="Upload and manage the single identification image for this model."
          onBack={() => navigate(backPath)}
        />

        <ErrorState
          title="Could not load the card image"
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
        eyebrow="Phone card images"
        title={
          model?.name
            ? `${model.name} card image`
            : "Card image"
        }
        description="Upload one identification image for this model. The same image is used across the catalog and phone cards."
        onBack={() => navigate(backPath)}
        actions={
          <Badge
            variant={serverImage ? "success" : "warning"}
          >
            {serverImage ? (
              <CheckCircle2 size={12} />
            ) : (
              <ImageIcon size={12} />
            )}
            {serverImage ? "Image ready" : "No image"}
          </Badge>
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        className="hidden"
        onChange={handleSelect}
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card
          title="Identification image"
          description="Preview of the image used on this phone's catalog card."
          bodyClassName="p-5"
        >
          {!imageToDisplay ? (
            <ImageDropzone
              onClick={openFilePicker}
              onFileSelect={handleFile}
            />
          ) : (
            <ImagePreview
              src={imageToDisplay}
              name={model?.name ?? data?.name}
              brand={model?.brand}
            />
          )}

          {fileError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-negative-100 bg-negative-50 px-4 py-3 text-xs text-negative-700"
            >
              {fileError}
            </div>
          )}

          <div className="mt-5 border-t border-line pt-4">
            <UploadActions
              canSave={!!selectedFile}
              canRemove={!!imageToDisplay}
              isUploading={uploadMutation.isPending}
              isDeleting={deleteMutation.isPending}
              onReplace={openFilePicker}
              onRemove={handleRemove}
              onSave={handleSave}
            />

            {uploadMutation.isPending && (
              <div className="mt-4 rounded-xl border border-line bg-surface-muted px-4 py-3">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-ink-soft">
                    Uploading image…
                  </span>
                  <span className="font-semibold text-brand-600">
                    {uploadProgress}%
                  </span>
                </div>

                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-strong">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-[width] duration-200 ease-out"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(uploadProgress, 4),
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {selectedFile &&
              !uploadMutation.isPending && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
                  You are previewing a new image. Choose{" "}
                  <span className="font-semibold">
                    Save image
                  </span>{" "}
                  to upload it.
                </div>
              )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card
            title="Image details"
            bodyClassName="p-5"
          >
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-subtle">Status</dt>
                <dd>
                  <Badge
                    variant={
                      previewUrl
                        ? "warning"
                        : serverImage
                          ? "success"
                          : "default"
                    }
                  >
                    {previewUrl
                      ? "Unsaved preview"
                      : serverImage
                        ? "Saved"
                        : "Not uploaded"}
                  </Badge>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-subtle">File</dt>
                <dd className="max-w-[60%] truncate text-right font-medium text-ink-soft">
                  {selectedFile
                    ? selectedFile.name
                    : serverImage
                      ? "Current card image"
                      : "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-subtle">Size</dt>
                <dd className="font-medium text-ink-soft">
                  {selectedFile
                    ? formatFileSize(selectedFile.size)
                    : "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-subtle">Format</dt>
                <dd className="font-medium text-ink-soft">
                  {selectedFile?.type
                    ? selectedFile.type.replace(
                        "image/",
                        "",
                      )
                    : serverImage
                      ? "WebP"
                      : "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-subtle">Model</dt>
                <dd className="max-w-[60%] truncate text-right font-medium text-ink-soft">
                  {model?.name ?? "Current model"}
                </dd>
              </div>
            </dl>
          </Card>

          <Card
            title="Image requirements"
            bodyClassName="p-5"
          >
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-xs">
              <div>
                <dt className="font-semibold uppercase tracking-[0.08em] text-faint">
                  Dimensions
                </dt>
                <dd className="mt-1 font-medium text-ink-soft">
                  Not enforced
                </dd>
              </div>

              <div>
                <dt className="font-semibold uppercase tracking-[0.08em] text-faint">
                  Aspect ratio
                </dt>
                <dd className="mt-1 font-medium text-ink-soft">
                  4:3 recommended
                </dd>
              </div>

              <div>
                <dt className="font-semibold uppercase tracking-[0.08em] text-faint">
                  Formats
                </dt>
                <dd className="mt-1 font-medium text-ink-soft">
                  PNG, JPG, WEBP
                </dd>
              </div>

              <div>
                <dt className="font-semibold uppercase tracking-[0.08em] text-faint">
                  Maximum size
                </dt>
                <dd className="mt-1 font-medium text-ink-soft">
                  {MAX_FILE_SIZE_MB} MB
                </dd>
              </div>
            </dl>

            <div className="mt-5 space-y-2.5 border-t border-line pt-4 text-xs leading-5 text-subtle">
              <p className="flex gap-2">
                <ShieldCheck
                  size={14}
                  className="mt-0.5 shrink-0 text-brand-500"
                />
                Use a centered product image with the phone
                clearly visible.
              </p>

              <p className="flex gap-2">
                <Info
                  size={14}
                  className="mt-0.5 shrink-0 text-brand-500"
                />
                No pixel dimensions are enforced. Keep the
                phone centred and uncropped so it frames well
                on catalog cards.
              </p>

              <p className="flex gap-2">
                <ImageIcon
                  size={14}
                  className="mt-0.5 shrink-0 text-brand-500"
                />
                The backend converts saved card images to WebP.
              </p>
            </div>
          </Card>
        </div>
      </div>

      {confirmRemoveOpen && (
        <Modal
          title="Remove card image?"
          description="This removes the identification image from this model. You can upload a new one later."
          icon={<AlertTriangle size={20} />}
          iconClassName="bg-negative-50 text-negative-600"
          role="alertdialog"
          onClose={() =>
            setConfirmRemoveOpen(false)
          }
          closeDisabled={deleteMutation.isPending}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() =>
                  setConfirmRemoveOpen(false)
                }
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>

              <Button
                variant="danger"
                onClick={() => {
                  void confirmRemove();
                }}
                loading={deleteMutation.isPending}
                disabled={deleteMutation.isPending}
                leftIcon={<Trash2 size={15} />}
              >
                Remove image
              </Button>
            </>
          }
        >
          <div className="px-5 py-5 sm:px-6">
            <p className="text-sm leading-6 text-subtle">
              The model will show no card image until a new
              image is uploaded.
            </p>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
              This also deletes the image stored for this
              model in Cloudinary.
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
