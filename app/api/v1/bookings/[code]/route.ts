import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { changeBookingStatus, findBooking } from "@/lib/db";
import type { Booking } from "@/lib/data";

type RouteContext = { params: Promise<{ code: string }> };

export async function GET(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const { code } = await context.params;
  try {
    const booking = await findBooking(code);
    if (!booking) return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
    return NextResponse.json(booking);
  } catch {
    return NextResponse.json({ error: "Database MySQL belum siap. Periksa server dan konfigurasi lokal." }, { status: 503 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || !["Menunggu", "Dikonfirmasi", "Selesai"].includes(String((input as Record<string, unknown>).status))) {
    return NextResponse.json({ error: "Status booking tidak valid." }, { status: 400 });
  }
  const { code } = await context.params;
  try {
    if (!await changeBookingStatus(code, (input as { status: Booking["status"] }).status)) {
      return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Status booking gagal disimpan ke MySQL." }, { status: 503 });
  }
}
