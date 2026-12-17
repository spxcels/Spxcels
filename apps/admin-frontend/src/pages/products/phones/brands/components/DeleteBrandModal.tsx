import { useRef, useState } from "react";
import {
  AlertTriangle,
  Trash2,
} from "lucide-react";

import type { Brand } from "@/api/brands";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  Button,
  Modal,
} from "@/components/ui";

type DeleteBrandModalProps = {
  brand: Brand;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

export default function DeleteBrandModal({
  brand,
  onClose,
  onConfirm,
}: DeleteBrandModalProps) {
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const deletingRef = useRef(false);
  const hasModels = brand.modelCount > 0;

  async function handleDelete() {
    if (deletingRef.current || hasModels) {
      return;
    }

    setError("");
    deletingRef.current = true;
    setDeleting(true);

    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Failed to delete brand.",
        ),
      );
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  return (
    <Modal
      role="alertdialog"
      size="sm"
      title="Delete brand?"
      description="This action permanently removes the brand from the catalog."
      icon={<AlertTriangle size={19} />}
      iconClassName="bg-negative-50 text-negative-600"
      onClose={onClose}
      closeDisabled={deleting}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={deleting}
          >
            Cancel
          </Button>

          <Button
            variant="danger"
            onClick={() => {
              void handleDelete();
            }}
            loading={deleting}
            disabled={deleting || hasModels}
            leftIcon={<Trash2 size={16} />}
          >
            Delete brand
          </Button>
        </>
      }
    >
      <div className="space-y-4 p-5 sm:p-6">
        <p className="text-sm leading-6 text-ink-soft">
          <span className="font-semibold text-ink">
            {brand.name}
          </span>{" "}
          will be permanently removed. This cannot be
          undone.
        </p>

        {hasModels && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
            This brand has {brand.modelCount}{" "}
            {brand.modelCount === 1
              ? "model"
              : "models"}
            . Delete or move those models before deleting
            the brand.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="whitespace-pre-line rounded-xl border border-negative-100 bg-negative-50 px-4 py-3 text-sm text-negative-700"
          >
            {error}
          </div>
        )}
      </div>
    </Modal>
  );
}
