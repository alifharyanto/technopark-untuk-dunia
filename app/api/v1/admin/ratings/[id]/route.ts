import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { deleteRating, updateRatingModeration } from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();

  const { id } = await params;
  const ratingId = parseInt(id, 10);
  if (isNaN(ratingId) || ratingId <= 0) {
    return NextResponse.json({ error: "ID rating tidak valid." }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { review, customerName, isHidden, rating } = body;

    const updated = await updateRatingModeration(ratingId, {
      review: typeof review === "string" ? review : undefined,
      customerName: typeof customerName === "string" ? customerName : undefined,
      isHidden: typeof isHidden === "boolean" ? isHidden : undefined,
      rating: typeof rating === "number" ? rating : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: "Rating tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Rating berhasil diperbarui." });
  } catch (error) {
    console.error("Gagal memperbarui rating:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data rating." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();

  const { id } = await params;
  const ratingId = parseInt(id, 10);
  if (isNaN(ratingId) || ratingId <= 0) {
    return NextResponse.json({ error: "ID rating tidak valid." }, { status: 400 });
  }

  try {
    const deleted = await deleteRating(ratingId);
    if (!deleted) {
      return NextResponse.json({ error: "Rating tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Rating berhasil dihapus." });
  } catch (error) {
    console.error("Gagal menghapus rating:", error);
    return NextResponse.json(
      { error: "Gagal menghapus data rating." },
      { status: 500 }
    );
  }
}
