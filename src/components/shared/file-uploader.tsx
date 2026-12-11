"use client";

import { LuImageUp as ImageUp, LuLoaderCircle as Loader2, LuTrash2 as Trash2, LuCloudUpload as UploadCloud } from "react-icons/lu";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const ALLOWED_RASTER_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/**
 * File uploader with strict raster MIME check (SVG blocked) and optional persisted upload handler.
 * When `onUploadFile` is supplied (Supabase Storage mode), persists cleanly via server action and
 * passes the returned signed URL to `onChange`; temporary `blob:` previews are used locally until
 * upload finishes.
 */
export function FileUploader({
  label,
  description = "PNG, JPG or WebP up to 2 MB",
  accept = "image/png,image/jpeg,image/webp",
  maxSizeMb = 2,
  value,
  onChange,
  onUpload,
  onUploadFile,
  variant = "dropzone",
  className,
}: {
  label: string;
  description?: string;
  accept?: string;
  maxSizeMb?: number;
  value?: string;
  onChange?: (previewUrl: string | undefined, file?: File) => void;
  onUpload?: (file: File) => Promise<void>;
  onUploadFile?: (file: File) => Promise<{ url?: string; error?: string }>;
  variant?: "dropzone" | "avatar";
  className?: string;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [localUpload, setLocalUpload] = useState<{ baseValue: string | undefined; url: string | undefined } | null>(null);
  const ownedUrl = useRef<string | null>(null);

  const preview = localUpload && localUpload.baseValue === value ? localUpload.url : value;

  useEffect(() => () => void (ownedUrl.current && URL.revokeObjectURL(ownedUrl.current)), []);

  const handleFile = useCallback(
    async (file?: File) => {
      if (!file) return;
      const requested = accept
        .split(",")
        .map((s) => s.trim())
        .filter((mime) => mime !== "image/svg+xml");
      const allowed = requested.filter((mime) =>
        (ALLOWED_RASTER_MIME_TYPES as readonly string[]).includes(mime),
      );
      if (
        file.type === "image/svg+xml" ||
        !(ALLOWED_RASTER_MIME_TYPES as readonly string[]).includes(file.type) ||
        !allowed.includes(file.type)
      ) {
        toast.error("Unsupported file type", {
          description: "Only PNG, JPEG, and WebP images are supported (SVG is not allowed).",
        });
        return;
      }
      if (file.size > maxSizeMb * 1024 * 1024) {
        toast.error(`File is larger than ${maxSizeMb} MB`);
        return;
      }

      if (onUploadFile) {
        setUploading(true);
        try {
          const result = await onUploadFile(file);
          if (result.url) {
            setLocalUpload({ baseValue: result.url, url: result.url });
            onChange?.(result.url, file);
            toast.success(`${label} uploaded`);
          } else {
            toast.error(result.error ?? `Unable to upload ${label}`);
          }
        } catch {
          toast.error(`Upload failed for ${label}`);
        } finally {
          setUploading(false);
        }
        return;
      }

      if (ownedUrl.current) URL.revokeObjectURL(ownedUrl.current);
      const url = URL.createObjectURL(file);
      ownedUrl.current = url;
      setLocalUpload({ baseValue: value, url });
      onChange?.(url, file);
      if (onUpload) {
        await onUpload(file);
      }
    },
    [accept, label, maxSizeMb, onChange, onUpload, onUploadFile, value],
  );

  const clear = () => {
    setLocalUpload({ baseValue: value, url: undefined });
    onChange?.(undefined);
    if (inputRef.current) inputRef.current.value = "";
  };

  const input = (
    <input
      ref={inputRef}
      id={id}
      type="file"
      accept={accept}
      className="sr-only"
      disabled={uploading}
      onChange={(e) => handleFile(e.target.files?.[0])}
    />
  );

  if (variant === "avatar") {
    return (
      <div className={cn("flex items-center gap-4", className)}>
        <div className="relative size-16 shrink-0 overflow-hidden rounded-full border bg-muted">
          {uploading ? (
            <Loader2 className="absolute inset-0 m-auto size-5 animate-spin text-primary" aria-hidden />
          ) : preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local or signed storage image preview
            <img src={preview} alt={`${label} preview`} className="size-full object-cover" />
          ) : (
            <ImageUp className="absolute inset-0 m-auto size-5 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="space-y-1.5">
          <p className="type-label">{label}</p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? <Loader2 className="animate-spin" /> : <UploadCloud />}
              {uploading ? "Uploading…" : "Upload"}
            </Button>
            {preview && !uploading && (
              <Button type="button" size="sm" variant="ghost" onClick={clear} aria-label={`Remove ${label}`}>
                <Trash2 />
              </Button>
            )}
          </div>
          <p className="type-caption text-muted-foreground">{description}</p>
        </div>
        {input}
      </div>
    );
  }

  return (
    <div className={className}>
      <span className="type-label mb-2 block">{label}</span>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-subtle px-4 py-6 text-center transition-colors hover:border-primary/50 hover:bg-primary/5 focus-within:ring-3 focus-within:ring-ring/30",
          dragging && "border-primary bg-primary/5",
        )}
      >
        {uploading ? (
          <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
        ) : preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local or signed storage image preview
          <img src={preview} alt={`${label} preview`} className="max-h-28 rounded-lg object-contain" />
        ) : (
          <span className="flex size-10 items-center justify-center rounded-full border bg-card shadow-xs">
            <UploadCloud className="size-4 text-muted-foreground" aria-hidden />
          </span>
        )}
        <span className="type-body-sm">
          <span className="font-medium text-primary">Click to upload</span> or drag and drop
        </span>
        <span className="type-caption text-muted-foreground">{description}</span>
        {input}
      </label>
      {preview && !uploading && (
        <Button type="button" size="sm" variant="ghost" className="mt-2" onClick={clear}>
          <Trash2 /> Remove
        </Button>
      )}
    </div>
  );
}
