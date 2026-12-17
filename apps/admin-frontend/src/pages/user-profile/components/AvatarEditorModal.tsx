import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type SyntheticEvent,
} from "react";
import clsx from "clsx";
import {
  AlertTriangle,
  Check,
  Crop,
  ImageIcon,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";

import { Button, Modal } from "@/components/ui";
import {
  clampCropOffset,
  getImageLayout,
  type CropOffset,
  type ImageSize,
} from "./avatar-crop";
import { renderAvatarCrop } from "./renderAvatarCrop";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_BUTTON_STEP = 0.2;
const PREVIEW_SIZE = 112;

type AvatarEditorModalProps = {
  imageUrl: string;
  fileName: string;
  uploading: boolean;
  progress: number;
  error: string;
  onCancel: () => void;
  onSave: (file: File) => Promise<void>;
};

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
};

export default function AvatarEditorModal({
  imageUrl,
  fileName,
  uploading,
  progress,
  error,
  onCancel,
  onSave,
}: AvatarEditorModalProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const zoomRef = useRef(MIN_ZOOM);

  const [stageSize, setStageSize] = useState(0);
  const [imageSize, setImageSize] =
    useState<ImageSize | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [offset, setOffset] = useState<CropOffset>({
    x: 0,
    y: 0,
  });
  const [dragging, setDragging] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [localError, setLocalError] = useState("");

  const busy = uploading || generating;
  const displayError = error || localError;

  useEffect(() => {
    const node = stageRef.current;

    if (!node) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      const nextSize = entry
        ? entry.contentRect.width
        : node.clientWidth;

      setStageSize(nextSize);
    });

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!imageSize || stageSize <= 0) {
      return;
    }

    setOffset((current) => {
      const next = clampCropOffset(
        current,
        zoom,
        imageSize,
        stageSize,
      );

      if (
        next.x === current.x &&
        next.y === current.y
      ) {
        return current;
      }

      return next;
    });
  }, [imageSize, stageSize, zoom]);

  const imageLayout = getImageLayout(
    imageSize,
    stageSize,
    zoom,
    offset,
  );

  const previewRatio =
    stageSize > 0 ? PREVIEW_SIZE / stageSize : 0;

  const applyZoom = (nextZoom: number) => {
    if (!imageLoaded || busy) {
      return;
    }

    const clampedZoom = Math.min(
      MAX_ZOOM,
      Math.max(MIN_ZOOM, nextZoom),
    );

    if (Math.abs(clampedZoom - zoomRef.current) < 0.001) {
      return;
    }

    const ratio = clampedZoom / zoomRef.current;

    zoomRef.current = clampedZoom;
    setZoom(clampedZoom);

    setOffset((current) =>
      clampCropOffset(
        {
          x: current.x * ratio,
          y: current.y * ratio,
        },
        clampedZoom,
        imageSize,
        stageSize,
      ),
    );
  };

  const resetCrop = () => {
    if (!imageLoaded || busy) {
      return;
    }

    zoomRef.current = MIN_ZOOM;
    setZoom(MIN_ZOOM);
    setOffset({ x: 0, y: 0 });
  };

  const handleImageLoad = (
    event: SyntheticEvent<HTMLImageElement>,
  ) => {
    const image = event.currentTarget;

    if (
      image.naturalWidth <= 0 ||
      image.naturalHeight <= 0
    ) {
      setImageLoaded(false);
      setLocalError(
        "This photo could not be loaded. Choose a different image.",
      );
      return;
    }

    setImageSize({
      width: image.naturalWidth,
      height: image.naturalHeight,
    });
    setImageLoaded(true);
    setLocalError("");
    zoomRef.current = MIN_ZOOM;
    setZoom(MIN_ZOOM);
    setOffset({ x: 0, y: 0 });
  };

  const handleImageError = () => {
    setImageLoaded(false);
    setImageSize(null);
    setLocalError(
      "This photo could not be loaded. Choose a different image.",
    );
  };

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (
      !imageLoaded ||
      busy ||
      (event.pointerType === "mouse" &&
        event.button !== 0)
    ) {
      return;
    }

    event.preventDefault();
    event.currentTarget.focus({
      preventScroll: true,
    });
    event.currentTarget.setPointerCapture(
      event.pointerId,
    );

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };

    setDragging(true);
  };

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    setOffset(
      clampCropOffset(
        {
          x:
            drag.originX +
            (event.clientX - drag.startX),
          y:
            drag.originY +
            (event.clientY - drag.startY),
        },
        zoom,
        imageSize,
        stageSize,
      ),
    );
  };

  const endDrag = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (dragRef.current?.pointerId !== event.pointerId) {
      return;
    }

    dragRef.current = null;
    setDragging(false);

    if (
      event.currentTarget.hasPointerCapture(
        event.pointerId,
      )
    ) {
      event.currentTarget.releasePointerCapture(
        event.pointerId,
      );
    }
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
  ) => {
    if (!imageLoaded || busy) {
      return;
    }

    const step = event.shiftKey ? 24 : 8;
    let deltaX = 0;
    let deltaY = 0;

    switch (event.key) {
      case "ArrowLeft":
        deltaX = -step;
        break;
      case "ArrowRight":
        deltaX = step;
        break;
      case "ArrowUp":
        deltaY = -step;
        break;
      case "ArrowDown":
        deltaY = step;
        break;
      default:
        return;
    }

    event.preventDefault();

    setOffset((current) =>
      clampCropOffset(
        {
          x: current.x + deltaX,
          y: current.y + deltaY,
        },
        zoom,
        imageSize,
        stageSize,
      ),
    );
  };

  const handleSave = async () => {
    const image = imageRef.current;

    if (
      !image ||
      !imageSize ||
      stageSize <= 0 ||
      !imageLoaded ||
      localError ||
      busy
    ) {
      return;
    }

    setGenerating(true);
    setLocalError("");

    try {
      const adjustedFile = await renderAvatarCrop({
        image,
        imageSize,
        stageSize,
        zoom,
        offset,
        fileName,
      });

      await onSave(adjustedFile);
    } catch (saveError) {
      setLocalError(
        saveError instanceof Error &&
          saveError.message.trim() !== ""
          ? saveError.message
          : "Unable to prepare the adjusted photo. Try again.",
      );
    } finally {
      setGenerating(false);
    }
  };

  const clampedProgress = Math.min(
    100,
    Math.max(0, progress),
  );

  return (
    <Modal
      title="Adjust profile photo"
      description="Drag the photo to reposition it, then zoom until the framing feels right."
      icon={<Crop size={20} />}
      size="lg"
      onClose={onCancel}
      closeDisabled={busy}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={() => {
              void handleSave();
            }}
            loading={busy}
            disabled={
              !imageLoaded ||
              stageSize <= 0 ||
              Boolean(localError) ||
              busy
            }
            leftIcon={<Check size={15} />}
          >
            Save Photo
          </Button>
        </>
      }
    >
      <div className="space-y-5 px-5 py-5 sm:px-6">
        {uploading && (
          <div
            className="space-y-2"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center justify-between text-xs font-medium text-subtle">
              <span>Uploading profile photo…</span>
              <span className="tabular-nums">
                {clampedProgress}%
              </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
              <div
                className="h-full rounded-full bg-brand-600 transition-[width] duration-150"
                style={{
                  width: `${clampedProgress}%`,
                }}
              />
            </div>
          </div>
        )}

        {displayError && (
          <div
            role="alert"
            className="flex gap-2.5 rounded-xl border border-negative-100 bg-negative-50 px-3.5 py-3 text-sm leading-5 text-negative-700"
          >
            <AlertTriangle
              size={17}
              className="mt-0.5 shrink-0"
            />
            <span>{displayError}</span>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-start">
          <div className="space-y-4">
            <div className="relative mx-auto w-full max-w-[380px]">
              <div
                ref={stageRef}
                role="group"
                tabIndex={imageLoaded ? 0 : -1}
                aria-label="Photo crop area. Drag to reposition the photo, or use the arrow keys to move it."
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onLostPointerCapture={() => {
                  dragRef.current = null;
                  setDragging(false);
                }}
                onKeyDown={handleKeyDown}
                className={clsx(
                  "relative aspect-square w-full touch-none select-none overflow-hidden rounded-2xl bg-slate-950 ring-1 ring-slate-900/10",
                  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200",
                  imageLoaded &&
                    !busy &&
                    (dragging
                      ? "cursor-grabbing"
                      : "cursor-grab"),
                )}
              >
                <img
                  ref={imageRef}
                  src={imageUrl}
                  alt=""
                  draggable={false}
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                  className="pointer-events-none absolute left-0 top-0 max-w-none select-none"
                  style={
                    imageLayout
                      ? {
                          width: imageLayout.width,
                          height: imageLayout.height,
                          transform: `translate3d(${imageLayout.x}px, ${imageLayout.y}px, 0)`,
                        }
                      : {
                          display: "none",
                        }
                  }
                />

                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-full w-full rounded-full border-2 border-white/80 shadow-[0_0_0_9999px_rgba(2,6,23,0.5)]" />
                </div>

                {!imageLoaded && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/70">
                    {displayError ? (
                      <ImageIcon size={28} />
                    ) : (
                      <Loader2
                        size={24}
                        className="animate-spin"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface-muted/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                  Zoom
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium tabular-nums text-ink-soft">
                    {Math.round(zoom * 100)}%
                  </span>

                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={resetCrop}
                    disabled={!imageLoaded || busy}
                    leftIcon={<RotateCcw size={14} />}
                  >
                    Reset
                  </Button>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2.5">
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  aria-label="Zoom out"
                  onClick={() =>
                    applyZoom(zoom - ZOOM_BUTTON_STEP)
                  }
                  disabled={!imageLoaded || busy}
                  className="h-9 w-9 rounded-full"
                >
                  <Minus size={16} />
                </Button>

                <input
                  type="range"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.01}
                  value={zoom}
                  onChange={(event) =>
                    applyZoom(
                      Number(event.target.value),
                    )
                  }
                  disabled={!imageLoaded || busy}
                  aria-label="Photo zoom"
                  className="h-2 w-full min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-line accent-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-50"
                />

                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  aria-label="Zoom in"
                  onClick={() =>
                    applyZoom(zoom + ZOOM_BUTTON_STEP)
                  }
                  disabled={!imageLoaded || busy}
                  className="h-9 w-9 rounded-full"
                >
                  <Plus size={16} />
                </Button>
              </div>
            </div>

            <p
              className="truncate text-center text-[11px] text-faint"
              title={fileName}
            >
              {fileName} · square 1:1 crop · 512 × 512 output
            </p>
          </div>

          <aside className="flex flex-col items-center gap-3 rounded-xl border border-line bg-surface-muted/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
              Avatar preview
            </p>

            <div
              role="img"
              aria-label="Circular avatar preview"
              className="relative h-28 w-28 overflow-hidden rounded-full bg-surface-strong ring-4 ring-brand-50"
            >
              {imageLayout && previewRatio > 0 && (
                <img
                  src={imageUrl}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="pointer-events-none absolute left-0 top-0 max-w-none select-none"
                  style={{
                    width: imageLayout.width * previewRatio,
                    height:
                      imageLayout.height * previewRatio,
                    transform: `translate3d(${
                      imageLayout.x * previewRatio
                    }px, ${
                      imageLayout.y * previewRatio
                    }px, 0)`,
                  }}
                />
              )}
            </div>

            <p className="text-center text-[11px] leading-5 text-faint">
              This is how your photo will appear across the
              admin console.
            </p>
          </aside>
        </div>
      </div>
    </Modal>
  );
}
