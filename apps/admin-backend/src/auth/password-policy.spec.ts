/// <reference types="jest" />

import { BadRequestException } from "@nestjs/common";
import { validate } from "class-validator";

import { ChangePasswordDto as AdminChangePasswordDto } from "../admin/dto/change-password.dto";
import { ChangePasswordDto } from "./dto/change-password.dto";
import {
  ADMIN_PASSWORD_MAX_BCRYPT_BYTES,
  ADMIN_PASSWORD_MIN_LENGTH,
  assertStrongAdminPassword,
  getAdminPasswordViolations,
} from "./password-policy";

const STRONG_PASSWORD = "Correct-Horse-Battery-Staple-9!";

const TOO_COMMON_MESSAGE = "New password is too common. Choose a less predictable password.";

const CHARACTER_CLASS_MESSAGE =
  "New password must include at least three of: lowercase letters, uppercase letters, numbers, symbols.";

// Keep this list in sync with `packages/db/prisma/seeds/admin.ts`.
const COMMON_WEAK_PASSWORDS = [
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
];

describe("administrator password policy", () => {
  it("accepts a long, non-common password with all character classes", () => {
    expect(getAdminPasswordViolations(STRONG_PASSWORD)).toEqual([]);
  });

  it("rejects passwords shorter than 12 characters and accepts the boundary", () => {
    expect(ADMIN_PASSWORD_MIN_LENGTH).toBe(12);

    expect(getAdminPasswordViolations("Short-1!")).toEqual([
      "New password must be at least 12 characters long.",
    ]);

    expect(getAdminPasswordViolations("Abcdefgh12!")).toEqual([
      "New password must be at least 12 characters long.",
    ]);

    expect(getAdminPasswordViolations("Abcdefgh123!")).toEqual([]);
  });

  it("rejects leading or trailing whitespace but allows internal spaces", () => {
    const paddedPasswords = [
      ` ${STRONG_PASSWORD}`,
      `${STRONG_PASSWORD} `,
      ` ${STRONG_PASSWORD} `,
      `\t${STRONG_PASSWORD}`,
      `${STRONG_PASSWORD}\n`,
    ];

    for (const password of paddedPasswords) {
      expect(getAdminPasswordViolations(password)).toContain(
        "New password must not have leading or trailing whitespace.",
      );
    }

    expect(getAdminPasswordViolations("Correct Horse Battery 9!")).toEqual([]);
  });

  it("enforces bcrypt's 72-byte UTF-8 limit", () => {
    const maxLengthPassword = `Aa1!${"x".repeat(68)}`;

    expect(Buffer.byteLength(maxLengthPassword, "utf8")).toBe(ADMIN_PASSWORD_MAX_BCRYPT_BYTES);
    expect(getAdminPasswordViolations(maxLengthPassword)).toEqual([]);

    const tooLongAsciiPassword = `${maxLengthPassword}x`;

    expect(Buffer.byteLength(tooLongAsciiPassword, "utf8")).toBe(
      ADMIN_PASSWORD_MAX_BCRYPT_BYTES + 1,
    );
    expect(getAdminPasswordViolations(tooLongAsciiPassword)).toEqual([
      "New password must be at most 72 bytes when UTF-8 encoded; longer passwords would be silently truncated by bcrypt.",
    ]);

    const maxLengthMultibytePassword = `Aa1!${"é".repeat(34)}`;

    expect(Buffer.byteLength(maxLengthMultibytePassword, "utf8")).toBe(
      ADMIN_PASSWORD_MAX_BCRYPT_BYTES,
    );
    expect(getAdminPasswordViolations(maxLengthMultibytePassword)).toEqual([]);

    const oversizedMultibytePassword = `Aa1!${"é".repeat(35)}`;

    expect(Buffer.byteLength(oversizedMultibytePassword, "utf8")).toBeGreaterThan(
      ADMIN_PASSWORD_MAX_BCRYPT_BYTES,
    );
    expect(getAdminPasswordViolations(oversizedMultibytePassword)).toEqual([
      "New password must be at most 72 bytes when UTF-8 encoded; longer passwords would be silently truncated by bcrypt.",
    ]);

    const oversizedFourBytePassword = `Aa1!${"😀".repeat(20)}`;

    expect(Buffer.byteLength(oversizedFourBytePassword, "utf8")).toBeGreaterThan(
      ADMIN_PASSWORD_MAX_BCRYPT_BYTES,
    );
    expect(Buffer.byteLength(oversizedFourBytePassword, "utf8")).toBe(84);
    expect(getAdminPasswordViolations(oversizedFourBytePassword)).toEqual([
      "New password must be at most 72 bytes when UTF-8 encoded; longer passwords would be silently truncated by bcrypt.",
    ]);
  });

  it("rejects the complete common weak-password list", () => {
    for (const password of COMMON_WEAK_PASSWORDS) {
      expect(getAdminPasswordViolations(password)).toContain(TOO_COMMON_MESSAGE);
    }

    expect(getAdminPasswordViolations("PASSWORD123!")).toEqual([TOO_COMMON_MESSAGE]);
  });

  it("requires at least three of the four character classes", () => {
    const acceptedPasswords = [
      STRONG_PASSWORD,
      "Lowercase123",
      "lowercase123!",
      "UPPERCASE123!",
      "NoDigitsHere!",
    ];

    for (const password of acceptedPasswords) {
      expect(getAdminPasswordViolations(password)).toEqual([]);
    }

    const rejectedPasswords = [
      "lowercase123",
      "UPPERCASE123",
      "MixedCaseOnly",
      "aaaaaaaaaaaa",
      "123456789012",
      "!!!!!!!!!!!!",
    ];

    for (const password of rejectedPasswords) {
      expect(getAdminPasswordViolations(password)).toEqual([CHARACTER_CLASS_MESSAGE]);
    }
  });

  it("throws a safe validation error without the password", () => {
    const password = "short";

    expect(() => assertStrongAdminPassword(password)).toThrow(BadRequestException);

    try {
      assertStrongAdminPassword(password);
    } catch (error) {
      const response = (error as BadRequestException).getResponse();

      expect(JSON.stringify(response)).not.toContain(password);
    }
  });

  it("applies the same policy through the DTOs", async () => {
    expect(AdminChangePasswordDto).toBe(ChangePasswordDto);

    const weakDto = Object.assign(new ChangePasswordDto(), {
      oldPassword: "old-password",
      newPassword: "short",
    });

    const weakErrors = await validate(weakDto);
    const newPasswordError = weakErrors.find((error) => error.property === "newPassword");

    expect(newPasswordError).toBeDefined();
    expect(Object.values(newPasswordError?.constraints ?? {}).join(" ")).toMatch(
      /at least 12 characters/,
    );

    const whitespaceDto = Object.assign(new ChangePasswordDto(), {
      oldPassword: "old-password",
      newPassword: ` ${STRONG_PASSWORD}`,
    });

    const whitespaceErrors = await validate(whitespaceDto);
    const whitespaceError = whitespaceErrors.find((error) => error.property === "newPassword");

    expect(whitespaceError).toBeDefined();
    expect(Object.values(whitespaceError?.constraints ?? {}).join(" ")).toMatch(
      /leading or trailing whitespace/,
    );

    const strongDto = Object.assign(new ChangePasswordDto(), {
      oldPassword: "old-password",
      newPassword: STRONG_PASSWORD,
    });

    await expect(validate(strongDto)).resolves.toEqual([]);
  });
});
