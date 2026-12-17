import TagInput from "./TagInput";

import { Input } from "@/components/ui";

type BasicInfoFormProps = {
  name: string;
  slug: string;

  newColor: string;
  newVariant: string;

  colors: string[];
  variants: string[];

  onNameChange: (value: string) => void;
  onSlugChange: (value: string) => void;

  onNewColorChange: (value: string) => void;
  onNewVariantChange: (value: string) => void;

  onAddColor: () => void;
  onAddVariant: () => void;

  onRemoveColor: (color: string) => void;
  onRemoveVariant: (variant: string) => void;

  phonePlaceholder?: string;
};

export default function BasicInfoForm({
  name,
  slug,
  newColor,
  newVariant,
  colors,
  variants,
  onNameChange,
  onSlugChange,
  onNewColorChange,
  onNewVariantChange,
  onAddColor,
  onAddVariant,
  onRemoveColor,
  onRemoveVariant,
  phonePlaceholder = "Enter phone model name",
}: BasicInfoFormProps) {
  return (
    <div className="space-y-6 rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-ink">
          Model identity
        </h2>
        <p className="mt-1 text-sm text-subtle">
          The name and slug identify this model across the
          catalog.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Input
          id="model-name"
          label="Phone name"
          value={name}
          onChange={(event) =>
            onNameChange(event.target.value)
          }
          placeholder={phonePlaceholder}
          autoComplete="off"
        />

        <Input
          id="model-slug"
          label="Slug"
          value={slug}
          onChange={(event) =>
            onSlugChange(event.target.value)
          }
          placeholder="Generated automatically"
          hint="Used in the model URL."
          autoComplete="off"
        />
      </div>

      <div className="border-t border-line pt-5">
        <h2 className="text-base font-semibold tracking-tight text-ink">
          Variants and colors
        </h2>
        <p className="mt-1 text-sm text-subtle">
          Add the available hardware variants and color
          options for this phone.
        </p>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <TagInput
            label="Colors"
            placeholder="Add a color"
            value={newColor}
            items={colors}
            onValueChange={onNewColorChange}
            onAdd={onAddColor}
            onRemove={onRemoveColor}
          />

          <TagInput
            label="Variants"
            placeholder="Add a variant"
            value={newVariant}
            items={variants}
            onValueChange={onNewVariantChange}
            onAdd={onAddVariant}
            onRemove={onRemoveVariant}
          />
        </div>
      </div>
    </div>
  );
}
