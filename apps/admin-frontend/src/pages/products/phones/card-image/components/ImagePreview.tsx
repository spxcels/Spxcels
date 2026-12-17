import { ImageOff } from "lucide-react";

type ImagePreviewProps = {
  src: string | null;
  name?: string;
  brand?: string;
};

export default function ImagePreview({
  src,
  name,
  brand,
}: ImagePreviewProps) {
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex aspect-[4/3] items-center justify-center bg-[radial-gradient(circle_at_center,#ffffff,#f8fafc)] p-6">
          {src ? (
            <img
              src={src}
              alt="Phone card image preview"
              draggable={false}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-3 text-faint">
              <ImageOff size={40} />

              <p className="text-sm">
                No card image selected
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">
              {brand || "Phone catalog"}
            </p>

            <p className="truncate text-sm font-semibold text-ink">
              {name || "Phone model"}
            </p>
          </div>

          <span className="shrink-0 rounded-full border border-line bg-surface-muted px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-subtle">
            Card
          </span>
        </div>
      </div>

      <p className="mt-2 text-center text-[11px] text-faint">
        Preview frame · the image is shown uncropped
      </p>
    </div>
  );
}
