import {
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui";

type UploadActionsProps = {
  canSave: boolean;
  canRemove: boolean;

  isUploading?: boolean;
  isDeleting?: boolean;

  showSaveButton?: boolean;

  onReplace: () => void;
  onRemove: () => void;
  onSave: () => void;
};

export default function UploadActions({
  canSave,
  canRemove,

  isUploading = false,
  isDeleting = false,

  showSaveButton = true,

  onReplace,
  onRemove,
  onSave,
}: UploadActionsProps) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2.5">
      <Button
        variant="secondary"
        onClick={onReplace}
        disabled={isUploading || isDeleting}
        leftIcon={<RefreshCw size={15} />}
      >
        Replace
      </Button>

      <Button
        variant="danger"
        onClick={onRemove}
        disabled={
          !canRemove ||
          isDeleting
        }
        loading={isDeleting}
        leftIcon={<Trash2 size={15} />}
      >
        Remove
      </Button>

      {showSaveButton && (
        <Button
          onClick={onSave}
          disabled={
            !canSave ||
            isUploading
          }
          loading={isUploading}
          leftIcon={<Save size={15} />}
        >
          Save image
        </Button>
      )}
    </div>
  );
}
