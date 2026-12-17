import { ClipboardPaste, Sparkles } from "lucide-react";

import {
  Button,
  Textarea,
} from "@/components/ui";

type ImportSpecificationsFormProps = {
  rawSpecifications: string;
  onChange: (value: string) => void;
  onCancel: () => void;
  onSave: () => void;
  isOrganizing: boolean;
};

export default function ImportSpecificationsForm({
  rawSpecifications,
  onChange,
  onCancel,
  onSave,
  isOrganizing,
}: ImportSpecificationsFormProps) {
  return (
    <section className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <header className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-ink">
            Paste raw specifications
          </h2>

          <p className="mt-1 text-sm text-subtle">
            Paste a specification sheet and the organizer will
            structure it into reviewable sections.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
          <Sparkles size={12} />
          Auto-organize
        </span>
      </header>

      <div className="p-5 sm:p-6">
        <Textarea
          id="raw-specifications"
          label="Raw specifications"
          value={rawSpecifications}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Paste raw specifications here, for example from a spec sheet or source page…"
          hint="The raw text is preserved alongside the organized sections."
          spellCheck={false}
          className="min-h-[420px] font-mono text-xs leading-6"
          leftIcon={<ClipboardPaste size={16} />}
        />

        <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-line pt-5 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={onCancel}
            disabled={isOrganizing}
          >
            Cancel
          </Button>

          <Button
            onClick={onSave}
            loading={isOrganizing}
            disabled={isOrganizing || !rawSpecifications.trim()}
          >
            Save &amp; organize
          </Button>
        </div>
      </div>
    </section>
  );
}
