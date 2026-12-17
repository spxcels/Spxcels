export const MAX_ADMIN_AVATAR_BYTES = 2 * 1024 * 1024;

export const ADMIN_AVATAR_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AdminAvatarMimeType =
  (typeof ADMIN_AVATAR_MIME_TYPES)[number];

type AvatarFileCandidate = {
  buffer?: unknown;
  mimetype?: unknown;
};

function startsWith(
  buffer: Buffer,
  signature: readonly number[],
  offset = 0,
): boolean {
  if (buffer.length < offset + signature.length) {
    return false;
  }

  return signature.every(
    (byte, index) => buffer[offset + index] === byte,
  );
}

function detectImageMimeType(
  buffer: Buffer,
): AdminAvatarMimeType | null {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }

  if (
    startsWith(buffer, [
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ])
  ) {
    return "image/png";
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

function looksLikeSvg(buffer: Buffer): boolean {
  const header = buffer
    .subarray(0, 512)
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .trimStart()
    .toLowerCase();

  return (
    header.startsWith("<svg") ||
    (header.startsWith("<?xml") &&
      header.includes("<svg"))
  );
}

function normalizeMimeType(
  value: unknown,
): string {
  if (typeof value !== "string") {
    return "";
  }

  const mimeType = value
    .split(";")[0]
    .trim()
    .toLowerCase();

  return mimeType === "image/jpg"
    ? "image/jpeg"
    : mimeType;
}

/**
 * Returns a safe, user-facing validation message, or null when valid.
 *
 * MIME types are client supplied, so the actual file signature is
 * checked after the type/size checks.
 */
export function validateAdminAvatarFile(
  file: AvatarFileCandidate | null | undefined,
): string | null {
  if (!file) {
    return "Choose a profile photo to upload.";
  }

  if (
    !Buffer.isBuffer(file.buffer) ||
    file.buffer.length === 0
  ) {
    return "The selected file is empty.";
  }

  const mimeType = normalizeMimeType(file.mimetype);

  if (
    mimeType === "image/svg+xml" ||
    looksLikeSvg(file.buffer)
  ) {
    return "SVG files are not supported. Choose a JPEG, PNG or WebP image.";
  }

  if (
    !ADMIN_AVATAR_MIME_TYPES.includes(
      mimeType as AdminAvatarMimeType,
    )
  ) {
    return "Choose a JPEG, PNG or WebP image.";
  }

  if (file.buffer.length > MAX_ADMIN_AVATAR_BYTES) {
    return "Profile photos must be 2 MB or smaller.";
  }

  const detectedType = detectImageMimeType(
    file.buffer,
  );

  if (!detectedType) {
    return "The selected file is not a valid JPEG, PNG or WebP image.";
  }

  if (detectedType !== mimeType) {
    return "The file contents do not match the selected image type.";
  }

  return null;
}
