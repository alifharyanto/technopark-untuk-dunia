import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { deleteCatalogImage, isCatalogImage, saveCatalogImage } from "@/lib/catalog-image";
import { findCatalogItem, removeCatalogItem, updateCatalogItem } from "@/lib/db";
import { readCatalogFields } from "@/lib/catalog-validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Form katalog tidak valid." }, { status: 400 });
  }
  const fields = readCatalogFields(form);
  const imageFile = form.get("image");
  const emptyImageSelection = typeof File !== "undefined" && imageFile instanceof File && imageFile.size === 0;
  if (!fields || (imageFile !== null && !emptyImageSelection && !isCatalogImage(imageFile))) {
    return NextResponse.json({ error: "Data katalog tidak valid. Pilih JPG, PNG, atau WebP dengan ukuran maksimal 5 MB." }, { status: 400 });
  }

  const { id } = await context.params;
  let uploadedImage = "";
  try {
    const currentItem = await findCatalogItem(id);
    if (!currentItem) return NextResponse.json({ error: "Item katalog tidak ditemukan." }, { status: 404 });

    uploadedImage = isCatalogImage(imageFile) ? await saveCatalogImage(imageFile) : currentItem.image;
    const item = { ...fields, image: uploadedImage };
    if (!await updateCatalogItem(id, item)) {
      if (uploadedImage !== currentItem.image) await deleteCatalogImage(uploadedImage);
      return NextResponse.json({ error: "Item katalog tidak ditemukan." }, { status: 404 });
    }

    if (uploadedImage !== currentItem.image) {
      await deleteCatalogImage(currentItem.image).catch((error: unknown) => {
        console.error("Gambar katalog lama gagal dihapus setelah penggantian.", error);
      });
    }
    return NextResponse.json({ item: { ...item, id } });
  } catch (error) {
    if (uploadedImage) {
      await deleteCatalogImage(uploadedImage).catch((cleanupError: unknown) => {
        console.error("Gagal membersihkan file gambar katalog setelah pembaruan gagal.", cleanupError);
      });
    }
    if (error instanceof Error && (error.message.includes("gambar katalog") || error.message.includes("Isi gambar"))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error instanceof Error ? `Item katalog gagal diperbarui: ${error.message}` : "Item katalog gagal diperbarui." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const { id } = await context.params;
  try {
    const currentItem = await findCatalogItem(id);
    if (!currentItem) return NextResponse.json({ error: "Item katalog tidak ditemukan." }, { status: 404 });
    if (!await removeCatalogItem(id)) return NextResponse.json({ error: "Item katalog tidak ditemukan." }, { status: 404 });
    await deleteCatalogImage(currentItem.image).catch((error: unknown) => {
      console.error("Gambar katalog gagal dihapus setelah item katalog dihapus.", error);
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? `Item katalog gagal dihapus: ${error.message}` : "Item katalog gagal dihapus." }, { status: 500 });
  }
}
