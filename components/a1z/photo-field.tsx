"use client";

// Optional photo upload for the quote form, /book and Contact. Up to three files.
// Large phone photos are shrunk in the browser (longest side 1600 px, JPEG) so they fit the 2 MB limit.
// The form owns the list (value/onChange), so photos stay put when a customer moves between steps.
import { useId, useRef, useState } from "react";
import { FileText, ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";

export type UploadFile = { name: string; type: string; data: string; size: number };
export type PickedFile = UploadFile & { preview: string };
type Picked = PickedFile;
/** What the server receives: the files without their on-screen previews. */
export const forUpload = (files: PickedFile[]): UploadFile[] => files.map(({ name, type, data, size }) => ({ name, type, data, size }));

const MAX_FILES = 3;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_SIDE = 1600;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(Error("Could not read a file."));
    reader.readAsDataURL(blob);
  });

/** Returns a JPEG no larger than MAX_SIDE on its longest side. Works for any image the browser can open (including iPhone HEIC in Safari). */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw Error("Could not prepare the photo.");
  return blob;
}

async function prepare(file: File, allowPdf: boolean): Promise<Picked> {
  if (allowPdf && file.type === "application/pdf") {
    if (file.size > MAX_BYTES) throw Error("PDF files must be 2 MB or smaller.");
    return { name: file.name, type: file.type, size: file.size, data: await toBase64(file), preview: "" };
  }
  // Keep small JPEG/PNG/WebP files as they are; shrink anything else the browser can open.
  let blob: Blob = file;
  let name = file.name;
  if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_BYTES) {
    try { blob = await shrink(file); } catch { throw Error("We couldn't open that photo. Please use a JPEG, PNG or WebP photo."); }
    name = name.replace(/\.[^.]+$/, "") + ".jpg";
  }
  if (blob.size > MAX_BYTES) throw Error("That photo is too large. Please choose a smaller one.");
  return { name, type: blob.type, size: blob.size, data: await toBase64(blob), preview: URL.createObjectURL(blob) };
}

export function PhotoField({
  label,
  help,
  allowPdf = false,
  value: files,
  onChange: update,
}: {
  label: string;
  help?: string;
  allowPdf?: boolean;
  value: PickedFile[];
  onChange: (files: PickedFile[]) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // A preview uses memory until it is released, so release it when its photo is removed.
  const release = (file: Picked) => { if (file.preview) URL.revokeObjectURL(file.preview); };

  async function add(list: FileList | null) {
    const incoming = Array.from(list || []);
    if (!incoming.length) return;
    if (files.length + incoming.length > MAX_FILES) { setError(`You can add up to ${MAX_FILES} files.`); return; }
    setBusy(true);
    setError("");
    try {
      update([...files, ...(await Promise.all(incoming.map((file) => prepare(file, allowPdf))))]);
    }
    catch (e) { setError(e instanceof Error ? e.message : "Could not add that file."); }
    finally { setBusy(false); }
  }

  return (
    <div>
      <p id={`${id}-label`} className="mb-1.5 text-sm font-semibold">
        {label} <span className="font-normal text-[var(--a1z-muted)]">(optional)</span>
      </p>
      <input
        ref={input}
        id={`${id}-input`}
        type="file"
        multiple
        accept={allowPdf ? "image/*,application/pdf" : "image/*"}
        className="sr-only"
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}
        onChange={(e) => { void add(e.target.files); e.target.value = ""; }}
      />
      <button
        type="button"
        disabled={busy || files.length >= MAX_FILES}
        onClick={() => input.current?.click()}
        className={cn(
          "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--a1z-line)] bg-[var(--a1z-surface-2)] p-4 text-sm font-semibold transition-colors",
          "hover:border-[var(--a1z-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)] disabled:cursor-not-allowed disabled:opacity-60",
        )}
      >
        <ImagePlus className="h-4 w-4" aria-hidden />
        {busy ? "Preparing…" : files.length >= MAX_FILES ? `${MAX_FILES} files added` : files.length ? "Add another" : "Add photos"}
      </button>
      <p id={`${id}-help`} className="mt-1.5 text-xs text-[var(--a1z-muted)]">
        {help ?? `Up to ${MAX_FILES} photos. Large photos are made smaller for you.`}
      </p>
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-semibold text-[var(--a1z-accent)]">{error}</p>}
      {files.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-3" aria-label="Added files">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="relative overflow-hidden rounded-xl border border-[var(--a1z-line)] bg-[var(--a1z-surface-2)]">
              {file.preview ? (
                // eslint-disable-next-line @next/next/no-img-element -- a local preview (blob: URL), not a site image
                <img src={file.preview} alt={file.name} className="aspect-square w-full object-cover" />
              ) : (
                <span className="flex aspect-square w-full flex-col items-center justify-center gap-1 p-2 text-center text-xs">
                  <FileText className="h-6 w-6" aria-hidden />
                  <span className="line-clamp-2 break-all">{file.name}</span>
                </span>
              )}
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => { release(file); update(files.filter((_, i) => i !== index)); }}
                className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
