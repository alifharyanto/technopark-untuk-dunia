import "server-only";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const uploadDirectory = path.join(process.cwd(), "public", "uploads", "printing");
const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".pdf", ".docx", ".xlsx"]);

export function isPrintingFile(value: FormDataEntryValue | null): value is File {
  if (typeof File === "undefined" || !(value instanceof File) || value.size === 0) return false;
  const dot = value.name.lastIndexOf(".");
  return dot >= 0 && allowedExtensions.has(value.name.slice(dot).toLowerCase());
}

export async function savePrintingFile(file: File) {
  if (!isPrintingFile(file)) throw new Error("Format file harus JPG, JPEG, PNG, PDF, DOCX, atau XLSX.");
  const dot = file.name.lastIndexOf(".");
  const extension = file.name.slice(dot).toLowerCase();
  await mkdir(uploadDirectory, { recursive: true });
  const filename = `${crypto.randomUUID()}${extension}`;
  await writeFile(path.join(uploadDirectory, filename), Buffer.from(await file.arrayBuffer()), { flag: "wx" });
  return { name: file.name, url: `/uploads/printing/${filename}` };
}

export async function deletePrintingFile(url: string) {
  const match = /^\/uploads\/printing\/([0-9a-f-]{36}\.(jpg|jpeg|png|pdf|docx|xlsx))$/i.exec(url);
  if (!match) return;
  await unlink(path.join(uploadDirectory, match[1])).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}
