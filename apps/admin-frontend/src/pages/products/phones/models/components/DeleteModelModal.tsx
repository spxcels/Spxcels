import { useRef, useState } from "react";
import {
  AlertTriangle,
  Trash2,
} from "lucide-react";

import type { PhoneModel } from "@/api/models";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  Button,
  Modal,
} from "@/components/ui";

type DeleteModelModalProps = {
  model: PhoneModel;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

export default function DeleteModelModal({
  model,
  onClose,
  onConfirm,
}: DeleteModelModalProps) {
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);

  async function handleDelete() {
    if (deletingRef.current) {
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
          "Failed to delete phone model.",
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
      title="Delete phone model?"
      description="This permanently removes the model and its catalog record."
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
            loading={deleting}
            disabled={deleting}
            leftIcon={<Trash2 size={16} />}
            onClick={() => {
              void handleDelete();
            }}
          >
            Delete model
          </Button>
        </>
      }
    >
      <div className="space-y-4 p-5 sm:p-6">
        <p className="text-sm leading-6 text-ink-soft">
          <span className="font-semibold text-ink">
            {model.name}
          </span>{" "}
          by {model.brand} will be permanently removed.
        </p>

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
