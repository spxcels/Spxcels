import {
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import {
  getSpecifications,
  previewSpecifications,
  saveSpecifications,
} from "@/api/organizer";

import { useModel } from "@/hooks/useModel";
import { getApiErrorMessage } from "@/lib/api-error";
import { Skeleton } from "@/components/ui";

import type {
  OrganizerResult,
  OrganizerSection,
} from "@/pages/products/phones/spec-organizer/types";

import PageHeader from "../components/PageHeader";

import EmptyState from "./components/EmptyState";
import ImportSpecificationsForm from "./components/ImportSpecificationsForm";
import SpecificationsToolbar from "./components/SpecificationsToolbar";
import SpecificationsViewer from "./components/SpecificationsViewer";

function OrganizerSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-5"
    >
      <span className="sr-only">
        Loading specifications...
      </span>

      <Skeleton className="h-[84px] w-full rounded-card" />

      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton
          key={index}
          className="h-48 w-full rounded-card"
        />
      ))}
    </div>
  );
}

export default function SpecOrganizerPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { modelId } = useParams();

  const [searchParams] = useSearchParams();

  const brandParam = Number(searchParams.get("brand"));

  const { data: model } = useModel(
    modelId ? Number(modelId) : undefined,
  );

  const [showImportForm, setShowImportForm] =
    useState(false);

  const [rawSpecifications, setRawSpecifications] =
    useState("");

  const [isLoading, setIsLoading] =
    useState(true);

  const [isOrganizing, setIsOrganizing] =
    useState(false);

  const [isSaving, setIsSaving] =
    useState(false);

  const [hasChanges, setHasChanges] =
    useState(false);

  const [organizedData, setOrganizedData] =
    useState<OrganizerResult | null>(null);

  /* ==========================================
     LOAD SAVED SPECIFICATIONS
  ========================================== */

  useEffect(() => {
    async function loadSpecifications() {
      if (!modelId) {
        setIsLoading(false);
        return;
      }

      try {
        const data =
          await getSpecifications(
            Number(modelId),
          );

        if (data) {
          setOrganizedData(data);

          setHasChanges(false);
        }
      } catch (error) {
        console.error(error);

        toast.error(
          getApiErrorMessage(
            error,
            "Could not load saved specifications.",
          ),
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadSpecifications();
  }, [modelId]);

  /* ==========================================
     ORGANIZE RAW SPECIFICATIONS
  ========================================== */

  async function handleOrganize() {
    if (!rawSpecifications.trim()) {
      toast.error(
        "Please paste specifications first.",
      );

      return;
    }

    try {
      setIsOrganizing(true);

      const result =
        await previewSpecifications(
          rawSpecifications,
        );

      setOrganizedData(result);

      // New specifications haven't been saved yet.
      setHasChanges(true);

      setShowImportForm(false);
    } catch (error) {
      console.error(error);

      toast.error(
        getApiErrorMessage(
          error,
          "Failed to organize specifications.",
        ),
      );
    } finally {
      setIsOrganizing(false);
    }
  }

  /* ==========================================
     CANCEL IMPORT
  ========================================== */

  function handleCancel() {
    setRawSpecifications("");

    setShowImportForm(false);
  }

  /* ==========================================
     IMPORT AGAIN
  ========================================== */

  function handleImportAgain() {
    if (organizedData) {
      setRawSpecifications(
        organizedData.raw,
      );
    }

    setOrganizedData(null);

    setHasChanges(false);

    setShowImportForm(true);
  }

  /* ==========================================
     UPDATE SECTION
  ========================================== */

  function handleSectionSave(
    section: OrganizerSection,
  ) {
    if (!organizedData) {
      return;
    }

    setOrganizedData({
      ...organizedData,

      sections:
        organizedData.sections.map(
          (currentSection) =>
            currentSection.title ===
            section.title
              ? section
              : currentSection,
        ),
    });

    setHasChanges(true);
  }

  /* ==========================================
     SAVE SPECIFICATIONS
  ========================================== */

  async function handleSaveSpecifications() {
    if (
      !organizedData ||
      !modelId
    ) {
      return;
    }

    try {
      setIsSaving(true);

      await saveSpecifications(
        Number(modelId),
        {
          phoneModelId:
            Number(modelId),

          raw:
            organizedData.raw,

          sections:
            organizedData.sections,

          warnings:
            organizedData.warnings,

          errors:
            organizedData.errors,
        },
      );

      setHasChanges(false);

      // Keep the dashboard and model views in sync after a direct
      // organizer save, which does not use the mutation hook.
      void queryClient.invalidateQueries({
        queryKey: ["phone-models"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["phone-model", Number(modelId)],
      });

      void queryClient.invalidateQueries({
        queryKey: [
          "phone-specifications",
          Number(modelId),
        ],
      });

      toast.success(
        "Specifications saved successfully.",
      );
    } catch (error) {
      console.error(error);

      toast.error(
        getApiErrorMessage(
          error,
          "Failed to save specifications.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  const brandId = model?.brandId ?? brandParam;

  const backPath = brandId
    ? `/admin/products/phones/editor/${modelId}?brand=${brandId}`
    : `/admin/products/phones/editor/${modelId}`;

  const title = model
    ? `${model.name} specifications`
    : "Specifications";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Specifications"
        title={title}
        description="Import, organize and edit the structured specification sections for this phone model."
        onBack={() => navigate(backPath)}
      />

      {isLoading ? (
        <OrganizerSkeleton />
      ) : (
        <>
          {!organizedData &&
            !showImportForm && (
              <EmptyState
                onAddSpecifications={() =>
                  setShowImportForm(true)
                }
              />
            )}

          {!organizedData &&
            showImportForm && (
              <ImportSpecificationsForm
                rawSpecifications={
                  rawSpecifications
                }
                onChange={
                  setRawSpecifications
                }
                onCancel={handleCancel}
                onSave={handleOrganize}
                isOrganizing={
                  isOrganizing
                }
              />
            )}

          {organizedData && (
            <>
              <SpecificationsToolbar
                hasChanges={
                  hasChanges
                }
                isSaving={
                  isSaving
                }
                onImportAgain={
                  handleImportAgain
                }
                onSave={
                  handleSaveSpecifications
                }
              />

              <SpecificationsViewer
                data={
                  organizedData
                }
                onSectionChange={
                  handleSectionSave
                }
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
