export type ImageSize = {
  width: number;
  height: number;
};

export type CropOffset = {
  x: number;
  y: number;
};

export type ImageLayout = {
  width: number;
  height: number;
  x: number;
  y: number;
};

function getCoverScale(
  imageSize: ImageSize,
  stageSize: number,
): number {
  return Math.max(
    stageSize / imageSize.width,
    stageSize / imageSize.height,
  );
}

/**
 * Keeps the rendered image covering the square stage. Any offset
 * that would reveal an empty edge is clamped back into bounds.
 */
export function clampCropOffset(
  offset: CropOffset,
  zoom: number,
  imageSize: ImageSize | null,
  stageSize: number,
): CropOffset {
  if (!imageSize || stageSize <= 0) {
    return offset;
  }

  const baseScale = getCoverScale(imageSize, stageSize);

  const maxX = Math.max(
    0,
    (imageSize.width * baseScale * zoom - stageSize) /
      2,
  );
  const maxY = Math.max(
    0,
    (imageSize.height * baseScale * zoom - stageSize) /
      2,
  );

  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

/**
 * Returns the image's rendered rectangle inside the square stage.
 * The same layout is used by the editor and the canvas export.
 */
export function getImageLayout(
  imageSize: ImageSize | null,
  stageSize: number,
  zoom: number,
  offset: CropOffset,
): ImageLayout | null {
  if (!imageSize || stageSize <= 0) {
    return null;
  }

  const baseScale = getCoverScale(imageSize, stageSize);
  const width = imageSize.width * baseScale * zoom;
  const height = imageSize.height * baseScale * zoom;

  return {
    width,
    height,
    x: stageSize / 2 - width / 2 + offset.x,
    y: stageSize / 2 - height / 2 + offset.y,
  };
}
