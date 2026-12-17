import { useState } from "react";
import { ImagePlus, UploadCloud } from "lucide-react";
import clsx from "clsx";

type ImageDropzoneProps = {
  onClick: () => void;
  onFileSelect: (file: File) => void;
};

export default function ImageDropzone({
  onClick,
  onFileSelect,
}: ImageDropzoneProps) {
  const [isDragging, setIsDragging] =
    useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      onDragEnter={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(event) => {
        event.preventDefault();

        if (
          !event.currentTarget.contains(
            event.relatedTarget as Node | null,
          )
        ) {
          setIsDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);

        const file =
          event.dataTransfer.files?.[0];

        if (file) {
          onFileSelect(file);
        }
      }}
      className={clsx(
        "group flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed px-6 text-center outline-none transition duration-200 ease-out",
        "focus-visible:ring-4 focus-visible:ring-brand-100",
        isDragging
          ? "border-brand-400 bg-brand-50 ring-4 ring-brand-100"
          : "border-line-strong bg-surface-muted/50 hover:border-brand-300 hover:bg-brand-50/40",
      )}
    >
      <div
        className={clsx(
          "flex h-16 w-16 items-center justify-center rounded-2xl bg-surface text-brand-600 shadow-sm ring-1 ring-line transition duration-200",
          isDragging
            ? "scale-105 bg-brand-50 ring-brand-200"
            : "group-hover:bg-brand-50 group-hover:ring-brand-100",
        )}
      >
        <ImagePlus size={30} />
      </div>

      <div>
        <h2 className="flex items-center justify-center gap-2 text-sm font-semibold text-ink">
          <UploadCloud
            size={16}
            className="text-brand-600"
          />
          {isDragging
            ? "Drop image to upload"
            : "Upload card image"}
        </h2>

        <p className="mt-1.5 text-xs leading-5 text-subtle">
          Drag and drop, or click to select a PNG, JPG or
          WEBP image.
        </p>

        <p className="mt-1 text-[11px] text-faint">
          Maximum file size: 10 MB
        </p>
      </div>
    </button>
  );
}
