import { Save } from "lucide-react";

import { Button } from "@/components/ui";

type SaveBarProps = {
  loading?: boolean;
  label?: string;
  onSave: () => void;
};

export default function SaveBar({
  loading = false,
  label = "Save changes",
  onSave,
}: SaveBarProps) {
  return (
    <div className="flex flex-col-reverse gap-3 rounded-card border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-faint">
        Changes are saved to the existing phone model record.
      </p>

      <Button
        onClick={onSave}
        loading={loading}
        disabled={loading}
        leftIcon={<Save size={16} />}
      >
        {label}
      </Button>
    </div>
  );
}
