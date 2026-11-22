import "server-only";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const uploadDirectory = path.join(process.cwd(), "public", "uploads", "karya");
const maxImageSize = 5 * 1024 * 1024;
const imageTypes = {
  "image/jpeg": {
    extension: "jpg",
    signature: (bytes: Buffer) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  },
  "image/png": {
    extension: "png",
    signature: (bytes: Buffer) => bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  },
  "image/webp": {
    extension: "webp",
    signature: (bytes: Buffer) => bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
  },
} as const;

export function isKaryaImage(value: FormDataEntryValue | null): value is File {
  return typeof File !== "undefined" && value instanceof File && value.size > 0;
}

export async function saveKaryaImage(file: File) {
  const imageType = imageTypes[file.type as keyof typeof imageTypes];
  if (!imageType) throw new Error("Gambar karya harus berformat JPG, PNG, atau WebP.");
  if (file.size > maxImageSize) throw new Error("Ukuran gambar karya maksimal 5 MB.");

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!imageType.signature(bytes)) throw new Error("Isi gambar tidak sesuai dengan format file yang dipilih.");

  await mkdir(uploadDirectory, { recursive: true });
  const filename = `${crypto.randomUUID()}.${imageType.extension}`;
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
