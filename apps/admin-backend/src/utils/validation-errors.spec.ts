/// <reference types="jest" />

import type { ValidationError } from "class-validator";

import {
  formatValidationIssues,
  summarizeValidationErrors,
} from "./validation-errors";

function createError(
  overrides: Partial<ValidationError> &
    Pick<ValidationError, "property">,
): ValidationError {
  return {
    children: [],
    ...overrides,
  } as ValidationError;
}

describe("validation error summaries", () => {
  it("keeps field names and messages but never submitted values", () => {
    const password = "super-secret-password";
    const errors = [
      createError({
        property: "password",
        value: password,
        target: { password },
        constraints: {
          minLength:
            "password must be longer than or equal to 12 characters",
        },
      }),
    ];

    const issues =
      summarizeValidationErrors(errors);
    const logMessage =
      formatValidationIssues(issues);

    expect(issues).toEqual([
      {
        field: "password",
        constraints: ["minLength"],
        messages: [
          "password must be longer than or equal to 12 characters",
        ],
      },
    ]);
    expect(logMessage).toBe(
      "password (minLength)",
    );
    expect(JSON.stringify(issues)).not.toContain(
      password,
    );
    expect(JSON.stringify(issues)).not.toContain(
      "target",
    );
    expect(logMessage).not.toContain(password);
  });

  it("includes nested field paths", () => {
    const errors = [
      createError({
        property: "profile",
        children: [
          createError({
            property: "email",
            constraints: {
              isEmail:
                "email must be an email",
            },
          }),
        ],
      }),
    ];

    const issues =
      summarizeValidationErrors(errors);

    expect(issues).toEqual([
      {
        field: "profile.email",
        constraints: ["isEmail"],
        messages: [
          "email must be an email",
        ],
      },
    ]);
  });

  it("sanitizes attacker-controlled field names in log output", () => {
    const errors = [
      createError({
        property: "password\ninjected-log-line",
        constraints: {
          whitelist:
            "property should not exist",
        },
      }),
    ];

    const logMessage = formatValidationIssues(
      summarizeValidationErrors(errors),
    );

    expect(logMessage).not.toContain("\n");
    expect(logMessage).toContain(
      "password_injected-log-line",
    );
  });
});
