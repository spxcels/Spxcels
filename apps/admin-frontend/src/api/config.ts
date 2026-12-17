export const REQUEST_TIMEOUT_MS = 15_000;

function invalidApiUrlError(): Error {
  return new Error(
    "VITE_API_URL must be an absolute HTTP or HTTPS URL, for example http://localhost:3000.",
  );
}

export function resolveApiBaseUrl(value: unknown): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw invalidApiUrlError();
  }

  let url: URL;

  try {
    url = new URL(value.trim());
  } catch {
    throw invalidApiUrlError();
  }

  if (
    (url.protocol !== "http:" &&
      url.protocol !== "https:") ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw invalidApiUrlError();
  }

  return url.toString().replace(/\/+$/, "");
}

export const API_BASE_URL = resolveApiBaseUrl(
  import.meta.env.VITE_API_URL,
);
