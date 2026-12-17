import {
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Building2,
  Save,
} from "lucide-react";

import type {
  Brand,
  CreateBrandDto,
  UpdateBrandDto,
} from "@/api/brands";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  Button,
  Input,
  Modal,
} from "@/components/ui";

type BrandFormValues = {
  name: string;
  slug: string;
  gsmarenaSlug: string;
  specsSource: string;
  mediaSource: string;
};

const EMPTY_VALUES: BrandFormValues = {
  name: "",
  slug: "",
  gsmarenaSlug: "",
  specsSource: "",
  mediaSource: "",
};

function valuesFromBrand(
  brand: Brand,
): BrandFormValues {
  return {
    name: brand.name,
    slug: brand.slug,
    gsmarenaSlug: brand.gsmarenaSlug ?? "",
    specsSource: brand.specsSource ?? "",
    mediaSource: brand.mediaSource ?? "",
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function trimOptional(
  value: string,
): string | undefined {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

type BaseProps = {
  existingBrands: Brand[];
  onClose: () => void;
};

type CreateProps = BaseProps & {
  mode: "create";
  onCreate: (
    payload: CreateBrandDto,
  ) => Promise<void>;
};

type EditProps = BaseProps & {
  mode: "edit";
  brand: Brand;
  onUpdate: (
    payload: UpdateBrandDto,
  ) => Promise<void>;
};

type BrandFormModalProps = CreateProps | EditProps;

export default function BrandFormModal(
  props: BrandFormModalProps,
) {
  const formId = useId();
  const { existingBrands, onClose } = props;
  const mode = props.mode;
  const brand = mode === "edit" ? props.brand : null;

  const [values, setValues] =
    useState<BrandFormValues>(() =>
      brand
        ? valuesFromBrand(brand)
        : { ...EMPTY_VALUES },
    );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const savingRef = useRef(false);
  const slugEditedRef = useRef(mode === "edit");

  const title =
    mode === "create" ? "Create brand" : "Edit brand";

  const description =
    mode === "create"
      ? "Add a manufacturer to the phone catalog. The slug is generated from the name unless you provide one."
      : `Update the catalog details for ${brand?.name ?? "this brand"}.`;

  function updateField(
    field: keyof BrandFormValues,
    value: string,
  ) {
    if (field === "slug") {
      slugEditedRef.current = true;
    }

    if (error) {
      setError("");
    }

    setValues((current) => {
      const next = {
        ...current,
        [field]: value,
      };

      if (
        field === "name" &&
        mode === "create" &&
        !slugEditedRef.current
      ) {
        next.slug = slugify(value);
      }

      return next;
    });
  }

  function validate(): string {
    const name = values.name.trim();
    const slug =
      values.slug.trim() ||
      (mode === "create" ? slugify(name) : "");

    if (!name) {
      return "Brand name is required.";
    }

    if (name.length > 100) {
      return "Brand name must be 100 characters or fewer.";
    }

    if (!slug) {
      return "Slug is required.";
    }

    if (slug.length > 100) {
      return "Slug must be 100 characters or fewer.";
    }

    const optionalFields = [
      ["GSMArena slug", values.gsmarenaSlug],
      ["Specs source", values.specsSource],
      ["Media source", values.mediaSource],
    ] as const;

    for (const [label, value] of optionalFields) {
      if (value.trim().length > 100) {
        return `${label} must be 100 characters or fewer.`;
      }
    }

    const duplicate = existingBrands.find(
      (existing) =>
        existing.id !== brand?.id &&
        (existing.name === name ||
          existing.slug === slug),
    );

    if (duplicate) {
      return duplicate.name === name
        ? `A brand named "${name}" already exists.`
        : `The slug "${slug}" is already in use.`;
    }

    return "";
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (savingRef.current) {
      return;
    }

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    const name = values.name.trim();
    const slug =
      values.slug.trim() || slugify(name);
    const gsmarenaSlug = trimOptional(
      values.gsmarenaSlug,
    );
    const specsSource = trimOptional(values.specsSource);
    const mediaSource = trimOptional(values.mediaSource);

    setError("");
    savingRef.current = true;
    setSaving(true);

    try {
      if (props.mode === "create") {
        await props.onCreate({
          name,
          slug,
          ...(gsmarenaSlug ? { gsmarenaSlug } : {}),
          ...(specsSource ? { specsSource } : {}),
          ...(mediaSource ? { mediaSource } : {}),
        });
      } else {
        await props.onUpdate({
          name,
          slug,
          gsmarenaSlug: gsmarenaSlug ?? null,
          specsSource: specsSource ?? null,
          mediaSource: mediaSource ?? null,
        });
      }

      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          mode === "create"
            ? "Failed to create brand."
            : "Failed to update brand.",
        ),
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal
      title={title}
      description={description}
      icon={<Building2 size={19} />}
      size="lg"
      onClose={onClose}
      closeDisabled={saving}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            form={formId}
            loading={saving}
            disabled={
              saving || !values.name.trim()
            }
            leftIcon={<Save size={16} />}
          >
            {mode === "create"
              ? "Create brand"
              : "Save changes"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit}
        className="space-y-5 p-5 sm:p-6"
      >
        {error && (
          <div
            role="alert"
            className="whitespace-pre-line rounded-xl border border-negative-100 bg-negative-50 px-4 py-3 text-sm text-negative-700"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Input
            id="brand-name"
            label="Brand name"
            value={values.name}
            onChange={(event) =>
              updateField("name", event.target.value)
            }
            placeholder="e.g. Samsung"
            maxLength={100}
            required
            autoFocus
            autoComplete="off"
          />

          <Input
            id="brand-slug"
            label="Slug"
            value={values.slug}
            onChange={(event) =>
              updateField("slug", event.target.value)
            }
            placeholder="e.g. samsung"
            maxLength={100}
            hint={
              mode === "create"
                ? "Leave blank to generate it from the name."
                : "Changing the slug changes the brand URL."
            }
            autoComplete="off"
          />

          <Input
            id="brand-gsmarena-slug"
            label="GSMArena slug"
            value={values.gsmarenaSlug}
            onChange={(event) =>
              updateField(
                "gsmarenaSlug",
                event.target.value,
              )
            }
            placeholder="e.g. samsung-galaxy-s24"
            maxLength={100}
            autoComplete="off"
          />

          <Input
            id="brand-specs-source"
            label="Specs source"
            value={values.specsSource}
            onChange={(event) =>
              updateField(
                "specsSource",
                event.target.value,
              )
            }
            placeholder="e.g. gsmarena"
            maxLength={100}
            autoComplete="off"
          />

          <div className="md:col-span-2">
            <Input
              id="brand-media-source"
              label="Media source"
              value={values.mediaSource}
              onChange={(event) =>
                updateField(
                  "mediaSource",
                  event.target.value,
                )
              }
              placeholder="e.g. manual"
              maxLength={100}
              hint="Optional source metadata used by catalog workflows."
              autoComplete="off"
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
