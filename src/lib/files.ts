import "server-only";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const SIGNATURES: { mime: string; ext: string; test: (b: Uint8Array) => boolean }[] = [
  { mime: "application/pdf", ext: "pdf", test: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
  { mime: "image/png", ext: "png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: "image/webp",
    ext: "webp",
    test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
];

/**
 * Validate an upload by its actual bytes (never trust the browser's claimed
 * type). Returns null if empty, throws a user-facing message if not allowed.
 */
export async function readUpload(file: FormDataEntryValue | null, allow: "image" | "document") {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Files must be 10 MB or smaller.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sig = SIGNATURES.find((s) => s.test(bytes));
  const allowed = allow === "image" ? ["image/png", "image/jpeg", "image/webp"] : SIGNATURES.map((s) => s.mime);
  if (!sig || !allowed.includes(sig.mime)) {
    throw new Error(allow === "image" ? "Please upload a JPG, PNG or WebP photo." : "Please upload a PDF, JPG, PNG or WebP file.");
  }
  const base = file.name.replace(/[^\w.\- ]+/g, "").slice(0, 80) || "upload";
  return { data: Buffer.from(bytes), mimeType: sig.mime, size: file.size, filename: base };
}
