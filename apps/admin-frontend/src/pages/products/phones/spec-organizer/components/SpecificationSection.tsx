import { useState } from "react";

import {
  Check,
  Pencil,
  X,
} from "lucide-react";

import SpecificationField from "./SpecificationField";
import SpecificationFieldEditor from "./SpecificationFieldEditor";

import type {
  OrganizerField,
  OrganizerSection,
} from "../types";

type SpecificationSectionProps = {
  section: OrganizerSection;

  onSave: (
    section: OrganizerSection,
  ) => void;
};

export default function SpecificationSection({
  section,
  onSave,
}: SpecificationSectionProps) {
  const [isEditing, setIsEditing] =
    useState(false);

  const [editedSection, setEditedSection] =
    useState(section);

  function updateField(
    index: number,
    values: string[],
  ) {
    const nextFields = [
      ...editedSection.fields,
    ];

    nextFields[index] = {
      ...nextFields[index],
      value: values,
    };

    setEditedSection({
      ...editedSection,
      fields: nextFields,
    });
  }

  function handleCancel() {
    setEditedSection(section);

    setIsEditing(false);
  }

  function handleSave() {
    onSave(editedSection);

    setIsEditing(false);
  }

  return (
    <section className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-muted/50 px-5 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-[15px] font-semibold tracking-tight text-ink">
            {editedSection.title}
          </h2>

          <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[10px] font-semibold tabular-nums text-faint">
            {editedSection.fields.length}
          </span>
        </div>

        {!isEditing ? (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            title="Edit section"
            aria-label={`Edit ${editedSection.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-faint transition hover:bg-brand-50 hover:text-brand-700"
          >
            <Pencil size={15} />
          </button>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleCancel}
              title="Cancel editing"
              aria-label="Cancel editing"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-faint transition hover:bg-negative-50 hover:text-negative-600"
            >
              <X size={16} />
            </button>

            <button
              type="button"
              onClick={handleSave}
              title="Apply section changes"
              aria-label="Apply section changes"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700 transition hover:bg-brand-100"
            >
              <Check size={16} />
            </button>
          </div>
        )}
      </header>

      <div>
        {editedSection.fields.map(
          (
            field: OrganizerField,
            index,
          ) =>
            isEditing ? (
              <SpecificationFieldEditor
                key={`${editedSection.title}-${field.label}-${index}`}
                field={field}
                onChange={(values) =>
                  updateField(
                    index,
                    values,
                  )
                }
              />
            ) : (
              <SpecificationField
                key={`${editedSection.title}-${field.label}-${index}`}
                field={field}
              />
            ),
        )}

        {editedSection.fields.length === 0 && (
          <p className="px-5 py-6 text-sm text-faint sm:px-6">
            This section has no fields.
          </p>
        )}
      </div>
    </section>
  );
}
