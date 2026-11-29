import { NextResponse } from "next/server";
import { getBookingRatingByToken, submitBookingRating } from "@/lib/db";
import { isRatingLinkExpired } from "@/lib/rating-link";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  if (!token || typeof token !== "string") {
    return NextResponse.json({ error: "Token tidak valid." }, { status: 400 });
  }

  try {
    const data = await getBookingRatingByToken(token);
    if (!data) {
      return NextResponse.json({ error: "Link rating tidak ditemukan atau sudah tidak valid." }, { status: 404 });
    }

    if (data.rating !== null) {
      return NextResponse.json({
        status: "completed",
        bookingCode: data.bookingCode,
        ratedAt: data.ratedAt,
        rating: data.rating,
        review: data.review,
      });
    }

    if (isRatingLinkExpired(data.expiresAt)) {
      return NextResponse.json({
        status: "expired",
        bookingCode: data.bookingCode,
        expiresAt: data.expiresAt,
        serviceType: data.serviceType,
        problem: data.problem,
        printDescription: data.printDescription,
      });
    }

    return NextResponse.json({
      status: "active",
      bookingCode: data.bookingCode,
      expiresAt: data.expiresAt,
      customerName: data.customerName,
      serviceType: data.serviceType,
      problem: data.problem,
      printDescription: data.printDescription,
    });
  } catch (error) {
    console.error("Gagal memuat link rating:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat memuat halaman rating." }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  if (!token || typeof token !== "string") {
    return NextResponse.json({ error: "Token tidak valid." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const rating = Number(body?.rating);
  const review = typeof body?.review === "string" ? body.review.trim() : "";
  const customerName = typeof body?.customerName === "string" ? body.customerName.trim() : undefined;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Silakan pilih bintang penilaian dari 1 sampai 5." }, { status: 400 });
  }

  if (review.length > 1000) {
    return NextResponse.json({ error: "Ulasan maksimal 1000 karakter." }, { status: 400 });
  }

  try {
    const result = await submitBookingRating(token, rating, review, customerName);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menyimpan rating.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
