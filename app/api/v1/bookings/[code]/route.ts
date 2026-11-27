import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { bookingCustomerDetailsSchema } from "@/lib/booking-customer-schema";
import { changeBookingStatus, findBooking, updateBookingCustomer } from "@/lib/db";
import type { Booking, BookingCustomerDetails } from "@/lib/data";

type RouteContext = { params: Promise<{ code: string }> };

export async function GET(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const { code } = await context.params;
  try {
    const booking = await findBooking(code);
    if (!booking) return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
    return NextResponse.json(booking);
  } catch (error) {
    console.error("Gagal mengambil data booking:", error);
    return NextResponse.json({ error: "Database MySQL belum siap. Periksa server dan konfigurasi lokal." }, { status: 503 });
  }
}

export async function PUT(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const input: unknown = await request.json().catch(() => null);
  const parsed = bookingCustomerDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json({ error: "Nama, nomor telepon, email, atau alamat pelanggan tidak valid." }, { status: 400 });
  }
  const customer: BookingCustomerDetails = parsed.data;
  const { code } = await context.params;
  try {
    const booking = await updateBookingCustomer(code, customer);
    if (!booking) return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
    return NextResponse.json(booking);
  } catch (error) {
    console.error("Data pelanggan booking gagal diperbarui.", error);
    return NextResponse.json({ error: "Data pelanggan gagal disimpan ke MySQL." }, { status: 503 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const input: unknown = await request.json().catch(() => null);
  const status = typeof input === "object" && input !== null ? String((input as Record<string, unknown>).status) : "";
  if (!["Menunggu", "Dikonfirmasi", "Siap diambil", "Selesai", "Dibatalkan"].includes(status)) {
    return NextResponse.json({ error: "Status booking tidak valid." }, { status: 400 });
  }
  const typedInput = input as { status: Booking["status"]; cancellationReason?: string };
  if (typedInput.status === "Dibatalkan" && !typedInput.cancellationReason?.trim()) {
    return NextResponse.json({ error: "Alasan pembatalan wajib diisi." }, { status: 400 });
  }
  const { code } = await context.params;
  try {
    const reason = typedInput.cancellationReason ? typedInput.cancellationReason.trim() : undefined;
    if (!await changeBookingStatus(code, typedInput.status, reason)) {
      return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Gagal update booking status:", error);
    return NextResponse.json({ error: "Status booking gagal disimpan ke MySQL." }, { status: 503 });
  }
}
