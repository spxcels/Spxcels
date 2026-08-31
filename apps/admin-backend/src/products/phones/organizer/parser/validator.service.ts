import { Injectable } from "@nestjs/common";

import type {
  ParsedField,
  ParsedSection,
  ParsedVariant,
} from "./parser.types";

@Injectable()
export class ValidatorService {
  validate(
    sections: ParsedSection[],
  ): string[] {
    const warnings: string[] = [];

    if (!sections.length) {
      warnings.push(
        "No specification sections were detected.",
      );

      return warnings;
    }

    const sectionTitles = new Set<string>();

    for (const section of sections) {
      this.validateSection(
        section,
        warnings,
        sectionTitles,
      );
    }

    return warnings;
  }

  /* ==========================================
     SECTION VALIDATION
  ========================================== */

  private validateSection(
    section: ParsedSection,
    warnings: string[],
    sectionTitles: Set<string>,
  ): void {
    const sectionTitle =
      section.title.trim();

    if (!sectionTitle) {
      warnings.push(
        "A specification section has an empty title.",
      );
    }

    const sectionKey =
      this.normalizeKey(sectionTitle);

    if (
      sectionKey &&
      sectionTitles.has(sectionKey)
    ) {
      warnings.push(
        `Duplicate section "${sectionTitle}" detected.`,
      );
    }

    if (sectionKey) {
      sectionTitles.add(sectionKey);
    }

    if (!section.fields.length) {
      warnings.push(
        `Section "${sectionTitle}" has no fields.`,
      );

      return;
    }

    const fieldLabels = new Set<string>();

    for (const field of section.fields) {
      this.validateField(
        section,
        field,
        warnings,
        fieldLabels,
      );
    }
  }

  /* ==========================================
     FIELD VALIDATION
  ========================================== */

  private validateField(
    section: ParsedSection,
    field: ParsedField,
    warnings: string[],
    fieldLabels: Set<string>,
  ): void {
    const label = field.label.trim();

    if (!label) {
      warnings.push(
        `Section "${section.title}" contains a field with no label.`,
      );
    }

    const fieldKey =
      this.normalizeKey(label);

    if (
      fieldKey &&
      fieldLabels.has(fieldKey)
    ) {
      warnings.push(
        `Section "${section.title}" contains duplicate field "${label}".`,
      );
    }

    if (fieldKey) {
      fieldLabels.add(fieldKey);
    }

    if (!field.value.length) {
      warnings.push(
        `"${label}" in section "${section.title}" has no value.`,
      );
    } else {
      const meaningfulValues =
        field.value.filter(
          (value) =>
            this.isMeaningfulValue(value),
        );

      if (
        meaningfulValues.length === 0
      ) {
        warnings.push(
          `"${label}" in section "${section.title}" has no meaningful value.`,
        );
      }
    }

    this.validateVariants(
      section,
      field,
      warnings,
    );
  }

  /* ==========================================
     VARIANT VALIDATION
  ========================================== */

  private validateVariants(
    section: ParsedSection,
    field: ParsedField,
    warnings: string[],
  ): void {
    if (!field.variants?.length) {
      return;
    }

    const variants = new Set<string>();

    for (const variant of field.variants) {
      this.validateVariant(
        section,
        field,
        variant,
        warnings,
        variants,
      );
    }
  }

  private validateVariant(
    section: ParsedSection,
    field: ParsedField,
    variant: ParsedVariant,
    warnings: string[],
    variants: Set<string>,
  ): void {
    const model =
      variant.model?.trim() ?? "";

    const value =
      variant.value?.trim() ?? "";

    if (!value) {
      warnings.push(
        `Variant in "${field.label}" under "${section.title}" has no value.`,
      );

      return;
    }

    const variantKey = [
      model,
      value,
    ]
      .join("|")
      .toLowerCase();

    if (variants.has(variantKey)) {
      warnings.push(
        `Duplicate variant "${model || value}" detected in "${field.label}".`,
      );

      return;
    }

    variants.add(variantKey);
  }

  /* ==========================================
     VALUE VALIDATION
  ========================================== */

  private isMeaningfulValue(
    value: string,
  ): boolean {
    const normalized =
      value
        .replace(/\s+/g, " ")
        .trim();

    if (!normalized) {
      return false;
    }

    // Common placeholders that should not
    // count as actual specification values.
    const placeholders = new Set([
      "—",
      "-",
      "–",
      "n/a",
      "na",
      "none",
      "null",
      "undefined",
    ]);

    return !placeholders.has(
      normalized.toLowerCase(),
    );
  }

  /* ==========================================
     NORMALIZED KEY
  ========================================== */

  private normalizeKey(
    value: string,
  ): string {
    return value
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }
}