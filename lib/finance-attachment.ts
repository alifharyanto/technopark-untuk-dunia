import "server-only";

import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const attachmentDirectory = path.join(process.cwd(), "data", "private", "finance-attachments");
const maxAttachmentSize = 5 * 1024 * 1024;
const attachmentTypes = {
  "image/jpeg": {
    extension: "jpg",
    contentType: "image/jpeg",
    signature: (bytes: Buffer) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  },
  "image/png": {
    extension: "png",
    contentType: "image/png",
    signature: (bytes: Buffer) => bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  },
  "image/webp": {
    extension: "webp",
    contentType: "image/webp",
    signature: (bytes: Buffer) => bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
  },
  "application/pdf": {
    extension: "pdf",
    contentType: "application/pdf",
    signature: (bytes: Buffer) => bytes.length >= 5 && bytes.toString("ascii", 0, 5) === "%PDF-",
  },
} as const;

type AttachmentType = (typeof attachmentTypes)[keyof typeof attachmentTypes];

export function isFinanceAttachment(value: FormDataEntryValue | null): value is File {
  return typeof File !== "undefined" && value instanceof File && value.size > 0;
}

export async function saveFinanceAttachment(file: File) {
  const attachmentType = attachmentTypes[file.type as keyof typeof attachmentTypes];
  if (!attachmentType) throw new Error("Lampiran harus berupa JPG, PNG, WebP, atau PDF.");
  if (file.size > maxAttachmentSize) throw new Error("Ukuran lampiran maksimal 5 MB.");

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!attachmentType.signature(bytes)) throw new Error("Isi lampiran tidak sesuai dengan format file yang dipilih.");

  await mkdir(attachmentDirectory, { recursive: true });
  const filename = `${crypto.randomUUID()}.${attachmentType.extension}`;
  await writeFile(path.join(attachmentDirectory, filename), bytes, { flag: "wx" });
  return filename;
}

export function getFinanceAttachmentType(filename: string): AttachmentType | null {
  const match = /^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/i.exec(filename);
  if (!match) return null;
  const extension = match[1].toLowerCase();
  return Object.values(attachmentTypes).find((type) => type.extension === extension) ?? null;
}

export async function readFinanceAttachment(filename: string) {
  if (!getFinanceAttachmentType(filename)) throw new Error("Lampiran tidak valid.");
  return readFile(path.join(attachmentDirectory, filename));
}

export async function deleteFinanceAttachment(filename: string) {
  if (!getFinanceAttachmentType(filename)) return;
  await unlink(path.join(attachmentDirectory, filename)).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}
