import axios from "axios";

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function flattenValidationValue(
  value: unknown,
): string[] {
  if (typeof value === "string") {
    const message = value.trim();
    return message ? [message] : [];
  }

  if (Array.isArray(value)) {
    return value.flatMap(
      flattenValidationValue,
    );
  }

  if (!isRecord(value)) {
    return [];
  }

  if (isRecord(value.constraints)) {
    return Object.values(
      value.constraints,
    ).flatMap(flattenValidationValue);
  }

  if (value.message !== undefined) {
    return flattenValidationValue(
      value.message,
    );
  }

  if (value.children !== undefined) {
    return flattenValidationValue(
      value.children,
    );
  }

  return [];
}

export function getApiErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (isRecord(data)) {
      const messages = flattenValidationValue(
        data.message ?? data.error,
      );

      if (messages.length > 0) {
        return messages.join("\n");
      }
    }

    if (
      error.code === "ECONNABORTED" ||
      error.code === "ETIMEDOUT"
    ) {
      return "The request timed out. Please try again.";
    }

    if (!error.response) {
      return "Unable to reach the server. Check your connection and try again.";
    }

    return `Request failed with status ${error.response.status}.`;
  }

  if (
    error instanceof Error &&
    error.message.trim() !== ""
  ) {
    return error.message;
  }

  return fallback;
}
