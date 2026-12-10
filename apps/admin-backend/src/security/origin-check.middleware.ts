import type { RequestHandler, Response } from "express";

const UNSAFE_METHODS = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

function normalizeOrigin(value: string): string | null {
  try {
    const url = new URL(value);

    if (url.origin === "null") {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

function rejectOrigin(response: Response): void {
  response.status(403).json({
    statusCode: 403,
    message: "Forbidden origin",
    error: "Forbidden",
  });
}

/**
 * Lightweight CSRF defense for unsafe methods.
 *
 * CORS only controls whether browser JavaScript may read a response; it
 * does not stop the server from processing a cross-site request. This
 * middleware rejects requests that explicitly identify an untrusted
 * Origin/Referer. Requests with neither header (curl, Postman, server
 * clients) are allowed, and OPTIONS preflights are never intercepted.
 */
export function createOriginCheckMiddleware(
  allowedOrigins: string[],
): RequestHandler {
  const allowed = new Set(allowedOrigins);

  return (request, response, next) => {
    if (!UNSAFE_METHODS.has(request.method.toUpperCase())) {
      next();
      return;
    }

    const originHeader = request.get("origin");

    let source: string | null;

    if (originHeader !== undefined) {
      if (originHeader.trim().toLowerCase() === "null") {
        rejectOrigin(response);
        return;
      }

      source = normalizeOrigin(originHeader);
    } else {
      const referer = request.get("referer");

      if (!referer) {
        next();
        return;
      }

      source = normalizeOrigin(referer);
    }

    if (!source || !allowed.has(source)) {
      rejectOrigin(response);
      return;
    }

    next();
  };
}
