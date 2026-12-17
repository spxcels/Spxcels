import { useState } from "react";
import {
  ArrowRight,
  Building2,
  Plus,
} from "lucide-react";

import type { Brand } from "@/api/brands";
import {
  Button,
  EmptyState,
  Modal,
} from "@/components/ui";

type StartModelModalProps = {
  brands: Brand[];
  onClose: () => void;
  onSelectBrand: (brandId: number) => void;
  onCreateBrand: () => void;
};

export default function StartModelModal({
  brands,
  onClose,
  onSelectBrand,
  onCreateBrand,
}: StartModelModalProps) {
  const [selected, setSelected] = useState<number | null>(
    brands.length === 1 ? brands[0].id : null,
  );

  return (
    <Modal
      title="Choose a brand"
      description="Every phone model belongs to a brand. Select one to continue to the model form."
      icon={<Building2 size={19} />}
      size="md"
      onClose={onClose}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
          >
            Cancel
          </Button>

          <Button
            disabled={selected === null}
            onClick={() => {
              if (selected !== null) {
                onSelectBrand(selected);
              }
            }}
            rightIcon={<ArrowRight size={16} />}
          >
            Continue
          </Button>
        </>
      }
    >
      <div className="p-5 sm:p-6">
        {brands.length === 0 ? (
          <EmptyState
            icon={<Building2 size={26} />}
            title="Create a brand first"
            description="Phone models are organized under brands. Create a brand before adding your first model."
            className="min-h-[240px]"
            action={
              <Button
                leftIcon={<Plus size={16} />}
                onClick={onCreateBrand}
              >
                Create brand
              </Button>
            }
          />
        ) : (
          <div className="max-h-[320px] space-y-1.5 overflow-y-auto pr-1">
            {brands.map((brand) => (
              <button
                key={brand.id}
                type="button"
                onClick={() => setSelected(brand.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
                  selected === brand.id
                    ? "border-brand-300 bg-brand-50"
                    : "border-line bg-surface hover:bg-surface-muted"
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-semibold text-brand-700 ring-1 ring-line">
                  {brand.name
                    .charAt(0)
                    .toUpperCase()}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink-soft">
                    {brand.name}
                  </span>
                  <span className="block truncate text-xs text-faint">
                    {brand.modelCount}{" "}
                    {brand.modelCount === 1
                      ? "model"
                      : "models"}
                  </span>
                </span>

                <span
                  className={`h-4 w-4 rounded-full border ${
                    selected === brand.id
                      ? "border-brand-600 bg-brand-600 ring-2 ring-brand-100"
                      : "border-line-strong"
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
