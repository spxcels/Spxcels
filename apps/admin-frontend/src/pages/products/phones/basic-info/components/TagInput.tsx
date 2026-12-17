import { Plus, X } from "lucide-react";

import {
  Button,
  Input,
} from "@/components/ui";

type TagInputProps = {
  label: string;
  placeholder: string;

  value: string;
  items: string[];

  onValueChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (item: string) => void;
};

export default function TagInput({
  label,
  placeholder,
  value,
  items,
  onValueChange,
  onAdd,
  onRemove,
}: TagInputProps) {
  return (
    <div className="space-y-2">
      <label className="block text-[13px] font-medium text-ink-soft">
        {label}
      </label>

      <div className="flex items-start gap-2">
        <Input
          value={value}
          onChange={(event) =>
            onValueChange(event.target.value)
          }
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              value.trim()
            ) {
              event.preventDefault();
              onAdd();
            }
          }}
          placeholder={placeholder}
        />

        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={onAdd}
          disabled={!value.trim()}
          aria-label={`Add ${label.toLowerCase()}`}
          className="shrink-0"
        >
          <Plus size={17} />
        </Button>
      </div>

      {items.length > 0 ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-muted px-2.5 py-1.5 text-xs font-medium text-ink-soft"
            >
              {item}

              <button
                type="button"
                onClick={() => onRemove(item)}
                aria-label={`Remove ${item}`}
                className="rounded-full p-0.5 text-faint transition hover:bg-negative-50 hover:text-negative-600"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-faint">
          No {label.toLowerCase()} added yet.
        </p>
      )}
    </div>
  );
}
