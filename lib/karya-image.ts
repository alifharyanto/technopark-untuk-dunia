import "server-only";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const uploadDirectory = path.join(process.cwd(), "public", "uploads", "karya");
const maxImageSize = 20 * 1024 * 1024;

function detectImageFormat(file: File, bytes: Buffer): { extension: "jpg" | "png" | "webp" } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { extension: "jpg" };
  }
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { extension: "png" };
  }
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    return { extension: "webp" };
  }
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (mime === "image/jpeg" || mime === "image/jpg" || mime === "image/pjpeg" || name.endsWith(".jpg") || name.endsWith(".jpeg")) {
    if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) return { extension: "jpg" };
  }
  return null;
}

export function isKaryaImage(value: FormDataEntryValue | null): value is File {
  return typeof File !== "undefined" && value instanceof File && value.size > 0;
}

export async function saveKaryaImage(file: File) {
  if (file.size > maxImageSize) throw new Error("Ukuran gambar karya maksimal 20 MB.");

  const bytes = Buffer.from(await file.arrayBuffer());
  const detected = detectImageFormat(file, bytes);
  if (!detected) throw new Error("Gambar karya harus berformat JPG, PNG, atau WebP.");

  await mkdir(uploadDirectory, { recursive: true });
  const filename = `${crypto.randomUUID()}.${detected.extension}`;
  await writeFile(path.join(uploadDirectory, filename), bytes, { flag: "wx" });
  return `/uploads/karya/${filename}`;
}

export async function deleteKaryaImage(image: string) {
  const match = /^\/uploads\/karya\/([0-9a-f-]{36})\.(jpg|png|webp)$/i.exec(image);
  if (!match) return;
  await unlink(path.join(uploadDirectory, `${match[1]}.${match[2]}`)).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}
