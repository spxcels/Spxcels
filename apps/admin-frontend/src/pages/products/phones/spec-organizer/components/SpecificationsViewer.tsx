import type {
  OrganizerResult,
  OrganizerSection,
} from "@/pages/products/phones/spec-organizer/types";

import SpecificationSection from "./SpecificationSection";

type SpecificationsViewerProps = {
  data: OrganizerResult;

  onSectionChange: (
    section: OrganizerSection,
  ) => void;
};

export default function SpecificationsViewer({
  data,
  onSectionChange,
}: SpecificationsViewerProps) {
  return (
    <div className="space-y-5">
      {data.warnings.length > 0 && (
        <div className="rounded-card border border-amber-200 bg-amber-50 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-amber-900">
            Warnings
          </h2>

          <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-6 text-amber-800">
            {data.warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {data.errors.length > 0 && (
        <div className="rounded-card border border-negative-100 bg-negative-50 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-negative-700">
            Errors
          </h2>

          <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-6 text-negative-700">
            {data.errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {data.sections.map((section) => (
        <SpecificationSection
          key={section.title}
          section={section}
          onSave={onSectionChange}
        />
      ))}
    </div>
  );
}
