import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { createOrRenewRatingLink, getBookingRatingByCode } from "@/lib/db";
import { getSiteOrigin } from "@/lib/site-url";
import { isRatingLinkExpired } from "@/lib/rating-link";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();

  const { searchParams } = new URL(request.url);
  const bookingCode = searchParams.get("bookingCode")?.trim();
  if (!bookingCode) {
    return NextResponse.json({ error: "Parameter bookingCode wajib diisi." }, { status: 400 });
  }

  try {
    const origin = (await getSiteOrigin()).origin;
    const existing = await getBookingRatingByCode(bookingCode);
    if (!existing) {
      return NextResponse.json({ error: "Belum ada link rating untuk kode ini." }, { status: 404 });
    }

    const isExpired = isRatingLinkExpired(existing.expiresAt);
    const status = existing.rating !== null ? "completed" : isExpired ? "expired" : "active";

    return NextResponse.json({
      status,
      bookingCode: existing.bookingCode,
      token: existing.token,
      expiresAt: existing.expiresAt,
      url: `${origin}/rating/${existing.token}`,
      rating: existing.rating,
      review: existing.review,
      ratedAt: existing.ratedAt,
    });
  } catch (error) {
    console.error("Gagal memeriksa status rating:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat memeriksa rating." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();

  const body = await request.json().catch(() => null);
  const bookingCode = typeof body?.bookingCode === "string" ? body.bookingCode.trim() : "";
  const renew = Boolean(body?.renew);

  if (!bookingCode) {
    return NextResponse.json({ error: "Kode booking wajib disertakan." }, { status: 400 });
  }

  try {
    const origin = (await getSiteOrigin()).origin;
    const result = await createOrRenewRatingLink(bookingCode, renew);

    return NextResponse.json({
      ...result,
      bookingCode,
      url: `${origin}/rating/${result.token}`,
    });
  } catch (error) {
    console.error("Gagal membuat/memperbarui link rating:", error);
    return NextResponse.json({ error: "Gagal membuat link rating." }, { status: 500 });
  }
}
