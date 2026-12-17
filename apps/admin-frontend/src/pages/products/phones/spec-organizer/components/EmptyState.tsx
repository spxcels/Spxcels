import { FileText, Plus } from "lucide-react";

import {
  Button,
  EmptyState,
} from "@/components/ui";

type EmptyStateProps = {
  onAddSpecifications: () => void;
};

export default function SpecOrganizerEmptyState({
  onAddSpecifications,
}: EmptyStateProps) {
  return (
    <EmptyState
      icon={<FileText size={28} />}
      title="No specifications yet"
      description="Import raw specifications for this model, then review and organize the fields into structured catalog data."
      action={
        <Button
          leftIcon={<Plus size={16} />}
          onClick={onAddSpecifications}
        >
          Add specifications
        </Button>
      }
    />
  );
}
