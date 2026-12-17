import type { ValidationError } from "class-validator";

export interface ValidationIssue {
  field: string;
  constraints: string[];
  messages: string[];
}

/**
 * Flattens class-validator errors into a safe summary.
 *
 * ValidationError objects can contain the rejected `value` and the full
 * `target` DTO. Neither is included here so request bodies (including
 * passwords) can never be written to logs or returned in HTTP responses.
 */
export function summarizeValidationErrors(
  errors: readonly ValidationError[],
  parentField = "",
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const error of errors) {
    const field = parentField
      ? `${parentField}.${error.property}`
      : error.property;

    const constraints = error.constraints ?? {};
    const constraintNames = Object.keys(constraints);
    const messages = Object.values(constraints).filter(
      (message): message is string =>
        typeof message === "string" && message.trim() !== "",
    );

    if (constraintNames.length > 0 || messages.length > 0) {
      issues.push({
        field,
        constraints: constraintNames,
        messages,
      });
    }

    if (error.children && error.children.length > 0) {
      issues.push(
        ...summarizeValidationErrors(
          error.children,
          field,
        ),
      );
    }
  }

  return issues;
}

/**
 * Builds a diagnostic log line containing field paths and validator names
 * only. Submitted values are deliberately omitted. Tokens are restricted to a
 * safe character set and length so non-whitelisted request keys cannot inject
 * line breaks or unbounded content into logs.
 */
export function formatValidationIssues(
  issues: readonly ValidationIssue[],
): string {
  return issues
    .map(({ field, constraints }) => {
      const safeField = sanitizeLogToken(field);
      const safeConstraints =
        constraints.map(sanitizeLogToken);

      return safeConstraints.length > 0
        ? `${safeField} (${safeConstraints.join(", ")})`
        : safeField;
    })
    .join("; ");
}

function sanitizeLogToken(value: string): string {
  return value
    .replace(/[^A-Za-z0-9_.$-]+/g, "_")
    .slice(0, 80);
}
