import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { createCatalogItem, listCatalog } from "@/lib/db";
import type { CatalogItem } from "@/lib/data";
import { isCatalogImage, saveCatalogImage } from "@/lib/catalog-image";
import { readCatalogFields } from "@/lib/catalog-validation";

export async function GET() {
  try {
    return NextResponse.json(await listCatalog());
  } catch {
    return NextResponse.json({ error: "Database MySQL belum siap. Periksa server dan konfigurasi lokal." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Form katalog tidak valid." }, { status: 400 });
  }

  const fields = readCatalogFields(form);
  const imageFile = form.get("image");
  if (!fields || !isCatalogImage(imageFile)) {
    return NextResponse.json({ error: "Nama, deskripsi, gambar, kategori, dan harga valid wajib diisi." }, { status: 400 });
  }

  let image = "";
  try {
    image = await saveCatalogImage(imageFile);
    const item: CatalogItem = { ...fields, id: `item-${crypto.randomUUID()}`, image };
    return NextResponse.json(await createCatalogItem(item), { status: 201 });
  } catch (error) {
    if (image) await removeUploadedImage(image);
    if (error instanceof Error && (error.message.includes("gambar katalog") || error.message.includes("Isi gambar"))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Gagal menyimpan katalog ke database MySQL.", error);
    return NextResponse.json({ error: "Item katalog gagal disimpan. Periksa koneksi database lokal." }, { status: 500 });
  }
}

async function removeUploadedImage(image: string) {
  const { deleteCatalogImage } = await import("@/lib/catalog-image");
  await deleteCatalogImage(image).catch((error: unknown) => {
    console.error("Gagal membersihkan file gambar katalog setelah penyimpanan gagal.", error);
  });
}
