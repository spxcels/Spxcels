import { BadRequestException } from "@nestjs/common";
import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
  type ValidatorConstraintInterface,
  ValidatorConstraint,
} from "class-validator";

export const ADMIN_PASSWORD_MIN_LENGTH = 12;
export const ADMIN_PASSWORD_MAX_BCRYPT_BYTES = 72;

/**
 * Shared administrator password policy.
 *
 * Keep this aligned with the first-administrator bootstrap rules in
 * `packages/db/prisma/seeds/admin.ts`: no leading or trailing whitespace,
 * 12+ characters, at most 72 UTF-8 bytes (bcrypt), the same common-password
 * list, and at least three of four character classes.
 */
const COMMON_WEAK_PASSWORDS = new Set([
  "adminadmin",
  "changeme",
  "changeme123",
  "letmein",
  "letmein123",
  "password",
  "password123",
  "password123!",
  "qwerty",
  "qwerty123",
  "spexcel123",
  "superadmin",
  "welcome",
  "welcome123",
]);

/**
 * Returns human-readable policy violations without echoing the password.
 */
export function getAdminPasswordViolations(password: unknown): string[] {
  if (typeof password !== "string") {
    return ["New password must be a string."];
  }

  const violations: string[] = [];
  const characterCount = Array.from(password).length;

  if (password !== password.trim()) {
    violations.push("New password must not have leading or trailing whitespace.");
  }

  if (Buffer.byteLength(password, "utf8") > ADMIN_PASSWORD_MAX_BCRYPT_BYTES) {
    violations.push(
      `New password must be at most ${ADMIN_PASSWORD_MAX_BCRYPT_BYTES} bytes when UTF-8 encoded; longer passwords would be silently truncated by bcrypt.`,
    );
  }

  if (characterCount < ADMIN_PASSWORD_MIN_LENGTH) {
    violations.push(`New password must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters long.`);
  }

  if (COMMON_WEAK_PASSWORDS.has(password.toLowerCase())) {
    violations.push("New password is too common. Choose a less predictable password.");
  }

  const characterClasses = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) =>
    pattern.test(password),
  ).length;

  if (characterClasses < 3) {
    violations.push(
      "New password must include at least three of: lowercase letters, uppercase letters, numbers, symbols.",
    );
  }

  return violations;
}

export function assertStrongAdminPassword(password: string): void {
  const violations = getAdminPasswordViolations(password);

  if (violations.length > 0) {
    throw new BadRequestException({
      statusCode: 400,
      error: "Bad Request",
      message: violations,
    });
  }
}

@ValidatorConstraint({
  name: "isStrongAdminPassword",
  async: false,
})
export class StrongAdminPasswordConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === "string" && getAdminPasswordViolations(value).length === 0;
  }

  defaultMessage(args: ValidationArguments): string {
    const violations = getAdminPasswordViolations(args.value);

    return violations.length > 0
      ? violations.join(" ")
      : "New password does not meet the password policy.";
  }
}

export function IsStrongAdminPassword(validationOptions?: ValidationOptions): PropertyDecorator {
  return (object, propertyName) => {
    registerDecorator({
      target: object.constructor,
      propertyName: String(propertyName),
      options: validationOptions,
      constraints: [],
      validator: StrongAdminPasswordConstraint,
    });
  };
}
