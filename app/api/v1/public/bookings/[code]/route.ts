import { NextResponse } from "next/server";
import { findBooking } from "@/lib/db";

type RouteContext = { params: Promise<{ code: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { code } = await context.params;
  try {
    const booking = await findBooking(code);
    if (!booking) return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
    return NextResponse.json({
      code: booking.code,
      name: booking.name,
      mode: booking.mode,
      createdAt: booking.createdAt,
      status: booking.status,
      cancellationReason: booking.cancellationReason || "",
    });
  } catch (error) {
    console.error("Ringkasan booking gagal dimuat.", error);
    return NextResponse.json({ error: "Database MySQL belum siap. Periksa server dan konfigurasi lokal." }, { status: 503 });
  }
}
