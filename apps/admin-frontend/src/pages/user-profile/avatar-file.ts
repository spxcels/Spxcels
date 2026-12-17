export const AVATAR_MAX_SIZE_MB = 2;
export const AVATAR_MAX_SIZE_BYTES =
  AVATAR_MAX_SIZE_MB * 1024 * 1024;

export const AVATAR_ACCEPT =
  "image/jpeg,image/png,image/webp";

export const AVATAR_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const AVATAR_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
];

export function validateAvatarFile(
  file: File,
): string | null {
  const extension =
    file.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = file.type.trim().toLowerCase();

  if (
    mimeType === "image/svg+xml" ||
    extension === "svg"
  ) {
    return "SVG files are not supported. Choose a JPEG, PNG or WebP image.";
  }

  if (
    !AVATAR_MIME_TYPES.includes(mimeType) &&
    !AVATAR_EXTENSIONS.includes(extension)
  ) {
    return "Choose a JPEG, PNG or WebP image.";
  }

  if (file.size === 0) {
    return "The selected file is empty.";
  }

  if (file.size > AVATAR_MAX_SIZE_BYTES) {
    return `Profile photos must be ${AVATAR_MAX_SIZE_MB} MB or smaller.`;
  }

  return null;
}
