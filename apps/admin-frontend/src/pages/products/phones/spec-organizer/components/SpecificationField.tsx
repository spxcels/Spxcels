import type {
  OrganizerField,
} from "../types";

type SpecificationFieldProps = {
  field: OrganizerField;
};

export default function SpecificationField({
  field,
}: SpecificationFieldProps) {
  return (
    <div className="grid grid-cols-1 gap-1.5 border-b border-line px-5 py-4 last:border-b-0 sm:grid-cols-[200px_1fr] sm:gap-8 sm:px-6">
      <div className="text-[13px] font-medium text-subtle sm:pt-0.5">
        {field.label}
      </div>

      <div className="space-y-1.5">
        {field.value.length > 0 ? (
          field.value.map((value, index) => (
            <div
              key={index}
              className="break-words whitespace-pre-wrap text-sm leading-6 text-ink-soft"
            >
              {value}
            </div>
          ))
        ) : (
          <span className="text-sm text-faint">—</span>
        )}
      </div>
    </div>
  );
}
