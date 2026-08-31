import { Injectable } from "@nestjs/common";

import type {
  ParsedField,
  ParsedSection,
} from "./parser.types";

@Injectable()
export class NormalizerService {
  normalize(
    sections: ParsedSection[],
  ): ParsedSection[] {
    const normalizedSections: ParsedSection[] = [];

    for (const section of sections) {
      const title = this.normalizeTitle(
        section.title,
      );

      if (!title) {
        continue;
      }

      const fields = section.fields
        .map((field) =>
          this.normalizeField(field),
        )
        .filter(
          (
            field,
          ): field is ParsedField =>
            field !== null,
        );

      if (fields.length === 0) {
        continue;
      }

      const existingSection =
        normalizedSections.find(
          (currentSection) =>
            this.sameKey(
              currentSection.title,
              title,
            ),
        );

      if (!existingSection) {
        normalizedSections.push({
          title,
          fields,
        });

        continue;
      }

      existingSection.fields =
        this.mergeFields(
          existingSection.fields,
          fields,
        );
    }

    return normalizedSections;
  }

  /* ==========================================
     FIELD NORMALIZATION
  ========================================== */

  private normalizeField(
    field: ParsedField,
  ): ParsedField | null {
    const label = this.normalizeLabel(
      field.label,
    );

    if (!label) {
      return null;
    }

    const value = this.normalizeValues(
      field.value,
    );

    if (value.length === 0) {
      return null;
    }

    return {
      ...field,
      label,
      value,
      variants: this.normalizeVariants(
        field.variants ?? [],
      ),
    };
  }

  /* ==========================================
     VALUE NORMALIZATION
  ========================================== */

  private normalizeValues(
    values: string[],
  ): string[] {
    const normalized: string[] = [];

    for (const rawValue of values) {
      const value =
        this.normalizeValue(rawValue);

      if (!value) {
        continue;
      }

      if (
        normalized.some(
          (existingValue) =>
            this.sameKey(
              existingValue,
              value,
            ),
        )
      ) {
        continue;
      }

      normalized.push(value);
    }

    return normalized;
  }

  private normalizeValue(
    value: string,
  ): string {
    return value
      // Normalize whitespace.
      .replace(/\s+/g, " ")

      // Remove source formatting bullets.
      .replace(/^[·•▪◦‣]\s*/, "")

      .trim();
  }

  /* ==========================================
     VARIANT NORMALIZATION
  ========================================== */

  private normalizeVariants(
    variants: ParsedField["variants"],
  ): ParsedField["variants"] {
    const normalized: ParsedField["variants"] =
      [];

    for (const variant of variants) {
      const model =
        variant.model
          ?.replace(/\s+/g, " ")
          .trim();

      const value =
        variant.value
          ?.replace(/\s+/g, " ")
          .trim();

      if (!value) {
        continue;
      }

      const exists =
        normalized.some(
          (existingVariant) =>
            existingVariant.model ===
              model &&
            this.sameKey(
              existingVariant.value,
              value,
            ),
        );

      if (exists) {
        continue;
      }

      normalized.push({
        ...(model ? { model } : {}),
        value,
      });
    }

    return normalized;
  }

  /* ==========================================
     TITLE / LABEL NORMALIZATION
  ========================================== */

  private normalizeTitle(
    title: string,
  ): string {
    return title
      .replace(/\s+/g, " ")
      .trim();
  }

  private normalizeLabel(
    label: string,
  ): string {
    return label
      .replace(/\s+/g, " ")
      .trim();
  }

  /* ==========================================
     FIELD MERGING
  ========================================== */

  private mergeFields(
    existingFields: ParsedField[],
    incomingFields: ParsedField[],
  ): ParsedField[] {
    const merged = [...existingFields];

    for (const incomingField of incomingFields) {
      const existingField =
        merged.find(
          (currentField) =>
            this.sameKey(
              currentField.label,
              incomingField.label,
            ),
        );

      if (!existingField) {
        merged.push({
          ...incomingField,
          value: [
            ...incomingField.value,
          ],
          variants: [
            ...(incomingField.variants ??
              []),
          ],
        });

        continue;
      }

      for (const value of incomingField.value) {
        const alreadyExists =
          existingField.value.some(
            (existingValue) =>
              this.sameKey(
                existingValue,
                value,
              ),
          );

        if (!alreadyExists) {
          existingField.value.push(
            value,
          );
        }
      }

      for (const variant of incomingField.variants ??
        []) {
        const alreadyExists =
          existingField.variants.some(
            (existingVariant) =>
              existingVariant.model ===
                variant.model &&
              this.sameKey(
                existingVariant.value,
                variant.value,
              ),
          );

        if (!alreadyExists) {
          existingField.variants.push(
            variant,
          );
        }
      }
    }

    return merged;
  }

  /* ==========================================
     CASE-INSENSITIVE COMPARISON
  ========================================== */

  private sameKey(
    first: string,
    second: string,
  ): boolean {
    return (
      first.trim().toLowerCase() ===
      second.trim().toLowerCase()
    );
  }
}