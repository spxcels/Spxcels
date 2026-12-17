import {
  AVATAR_MAX_SIZE_BYTES,
  AVATAR_MIME_TYPES,
} from "../avatar-file";
import { getImageLayout } from "./avatar-crop";

const OUTPUT_SIZE = 512;
const WEBP_QUALITIES = [0.92, 0.82, 0.72, 0.62];
const JPEG_QUALITIES = [0.9, 0.8];

type ImageSize = {
  width: number;
  height: number;
};

type CropOffset = {
  x: number;
  y: number;
};

type RenderAvatarCropInput = {
  image: HTMLImageElement;
  imageSize: ImageSize;
  stageSize: number;
  zoom: number;
  offset: CropOffset;
  fileName?: string;
};

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}

function isAcceptedMimeType(type: string): boolean {
  return (AVATAR_MIME_TYPES as readonly string[]).includes(
    type,
  );
}

function extensionForMimeType(type: string): string {
  if (type === "image/jpeg") {
    return "jpg";
  }

  if (type === "image/png") {
    return "png";
  }

  return "webp";
}

async function encodeAvatar(
  canvas: HTMLCanvasElement,
): Promise<Blob> {
  for (const quality of WEBP_QUALITIES) {
    const blob = await canvasToBlob(
      canvas,
      "image/webp",
      quality,
    );

    if (
      blob &&
      blob.type === "image/webp" &&
      blob.size <= AVATAR_MAX_SIZE_BYTES
    ) {
      return blob;
    }
  }

  for (const quality of JPEG_QUALITIES) {
    const blob = await canvasToBlob(
      canvas,
      "image/jpeg",
      quality,
    );

    if (
      blob &&
      blob.type === "image/jpeg" &&
      blob.size <= AVATAR_MAX_SIZE_BYTES
    ) {
      return blob;
    }
  }

  const png = await canvasToBlob(
    canvas,
    "image/png",
  );

  if (
    png &&
    png.type === "image/png" &&
    png.size <= AVATAR_MAX_SIZE_BYTES
  ) {
    return png;
  }

  throw new Error(
    "The adjusted photo is still larger than 2 MB. Try a different image.",
  );
}

function buildFileName(
  originalName: string | undefined,
  mimeType: string,
): string {
  const stem = (originalName ?? "avatar")
    .replace(/\.[^.]+$/, "")
    .trim();

  const safeStem =
    stem.replace(/[^a-zA-Z0-9_-]+/g, "-") ||
    "avatar";

  return `${safeStem}-adjusted.${extensionForMimeType(
    mimeType,
  )}`;
}

/**
 * Draws the portion of the image visible inside the square editor
 * stage and encodes it as an accepted avatar format.
 */
export async function renderAvatarCrop({
  image,
  imageSize,
  stageSize,
  zoom,
  offset,
  fileName,
}: RenderAvatarCropInput): Promise<File> {
  if (
    stageSize <= 0 ||
    imageSize.width <= 0 ||
    imageSize.height <= 0
  ) {
    throw new Error(
      "The selected photo is not ready yet. Try again.",
    );
  }

  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error(
      "Your browser could not prepare the photo. Try another browser.",
    );
  }

  const layout = getImageLayout(
    imageSize,
    stageSize,
    zoom,
    offset,
  );

  if (!layout) {
    throw new Error(
      "The selected photo is not ready yet. Try again.",
    );
  }

  const outputScale = OUTPUT_SIZE / stageSize;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    layout.x * outputScale,
    layout.y * outputScale,
    layout.width * outputScale,
    layout.height * outputScale,
  );

  const blob = await encodeAvatar(canvas);

  if (!isAcceptedMimeType(blob.type)) {
    throw new Error(
      "Your browser produced an unsupported image format.",
    );
  }

  if (blob.size > AVATAR_MAX_SIZE_BYTES) {
    throw new Error(
      "The adjusted photo must be 2 MB or smaller.",
    );
  }

  return new File(
    [blob],
    buildFileName(fileName, blob.type),
    {
      type: blob.type,
      lastModified: Date.now(),
    },
  );
}
