import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

const FINGERPRINT_CONTEXT =
  "spxcel.admin.password-fingerprint.v1";

/**
 * Derives a keyed fingerprint from the persisted bcrypt hash.
 *
 * The fingerprint is safe to place in a signed JWT: it cannot be used to
 * verify password guesses without the server-side JWT secret. Because the
 * bcrypt hash changes on every password update, previously issued tokens stop
 * matching and are rejected without needing a schema change or shared session
 * store.
 */
export function createPasswordFingerprint(
  passwordHash: string,
  secret: string,
): string {
  return createHmac("sha256", secret)
    .update(FINGERPRINT_CONTEXT)
    .update("\0")
    .update(passwordHash)
    .digest("base64url");
}

export function passwordFingerprintsMatch(
  expected: string,
  actual: unknown,
): boolean {
  if (typeof actual !== "string") {
    return false;
  }

  const expectedBuffer = Buffer.from(
    expected,
    "utf8",
  );
  const actualBuffer = Buffer.from(actual, "utf8");

  if (
    expectedBuffer.length !== actualBuffer.length
  ) {
    return false;
  }

  return timingSafeEqual(
    expectedBuffer,
    actualBuffer,
  );
}
