import type {
  OrganizerField,
} from "../types";

import { Textarea } from "@/components/ui";

type SpecificationFieldEditorProps = {
  field: OrganizerField;

  onChange: (
    value: string[],
  ) => void;
};

export default function SpecificationFieldEditor({
  field,
  onChange,
}: SpecificationFieldEditorProps) {
  function updateValue(
    index: number,
    value: string,
  ) {
    const nextValues = [...field.value];

    nextValues[index] = value;

    onChange(nextValues);
  }

  return (
    <div className="grid grid-cols-1 gap-1.5 border-b border-line bg-surface-muted/30 px-5 py-4 last:border-b-0 sm:grid-cols-[200px_1fr] sm:gap-8 sm:px-6">
      <div className="text-[13px] font-medium text-subtle sm:pt-3">
        {field.label}
      </div>

      <div className="space-y-3">
        {field.value.length > 0 ? (
          field.value.map(
            (value, index) => (
              <Textarea
                key={index}
                value={value}
                rows={Math.max(
                  2,
                  value.split("\n").length,
                )}
                onChange={(event) =>
                  updateValue(
                    index,
                    event.target.value,
                  )
                }
                className="min-h-0 bg-surface text-sm"
              />
            ),
          )
        ) : (
          <Textarea
            value=""
            rows={2}
            placeholder="Enter specification…"
            onChange={(event) =>
              onChange([
                event.target.value,
              ])
            }
            className="min-h-0 bg-surface text-sm"
          />
        )}
      </div>
    </div>
  );
}
