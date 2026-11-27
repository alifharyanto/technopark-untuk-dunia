import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { deleteKaryaImage, isKaryaImage, saveKaryaImage } from "@/lib/karya-image";

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Form unggah gambar tidak valid." }, { status: 400 });
  }
  const file = form.get("image");
  if (!isKaryaImage(file)) {
    return NextResponse.json({ error: "Pilih file JPG, PNG, atau WebP dengan ukuran maksimal 20 MB." }, { status: 400 });
  }
  try {
    return NextResponse.json({ image: await saveKaryaImage(file) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && (error.message.includes("gambar karya") || error.message.includes("Isi gambar"))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Gambar karya gagal disimpan.", error);
    return NextResponse.json({ error: "Gambar karya gagal disimpan." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || !("image" in input)
    || typeof input.image !== "string"
    || !/^\/uploads\/karya\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(input.image)) {
    return NextResponse.json({ error: "Gambar karya tidak valid." }, { status: 400 });
  }
  try {
    await deleteKaryaImage(input.image);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Gambar karya gagal dibersihkan.", error);
    return NextResponse.json({ error: "Gambar karya gagal dihapus." }, { status: 500 });
  }
}
