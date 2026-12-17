import {
  RefreshCcw,
  Save,
} from "lucide-react";

import {
  Badge,
  Button,
} from "@/components/ui";

type SpecificationsToolbarProps = {
  hasChanges?: boolean;

  isSaving?: boolean;

  onImportAgain: () => void;

  onSave?: () => void;
};

export default function SpecificationsToolbar({
  hasChanges = false,
  isSaving = false,
  onImportAgain,
  onSave,
}: SpecificationsToolbarProps) {
  return (
    <div className="flex flex-col gap-4 rounded-card border border-line bg-surface px-5 py-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            Organized specifications
          </h2>

          <Badge
            variant={hasChanges ? "warning" : "success"}
          >
            {hasChanges ? "Unsaved changes" : "Saved"}
          </Badge>
        </div>

        <p className="mt-1 text-sm text-subtle">
          Review and edit organized specifications before
          saving.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          onClick={onImportAgain}
          leftIcon={<RefreshCcw size={15} />}
        >
          Import again
        </Button>

        <Button
          disabled={!hasChanges || isSaving}
          loading={isSaving}
          onClick={onSave}
          leftIcon={<Save size={15} />}
        >
          Save changes
        </Button>
      </div>
    </div>
  );
}
