import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { createBooking, listBookings } from "@/lib/db";
import type { Booking } from "@/lib/data";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  try {
    return NextResponse.json(await listBookings());
  } catch (error) {
    console.error("Daftar booking admin gagal dimuat.", error);
    return NextResponse.json({ error: "Database MySQL belum siap. Periksa server dan konfigurasi lokal." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => null);
  if (!isBookingInput(input)) {
    return NextResponse.json({ error: "Lengkapi nama, telepon, alamat, dan deskripsi masalah dengan data yang valid." }, { status: 400 });
  }
  const booking: Booking = { ...input, createdAt: new Date().toISOString(), status: "Menunggu" };
  try {
    return NextResponse.json(await createBooking(booking), { status: 201 });
  } catch {
    return NextResponse.json({ error: "Booking gagal disimpan. Coba buat permintaan baru." }, { status: 500 });
  }
}

function isBookingInput(value: unknown): value is Pick<Booking, "code" | "name" | "phone" | "email" | "address" | "problem" | "mode" | "media"> {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  if (typeof item.email !== "string" || (item.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email))) return false;
  if (!Array.isArray(item.media) || item.media.length > 3
    || !item.media.every((media) => typeof media === "string" && media.startsWith("data:") && media.length <= 1_100_000)
    || item.media.reduce((total, media) => total + (typeof media === "string" ? media.length : 0), 0) > 3_300_000) return false;
  return typeof item.code === "string" && /^UD-\d{6}-[A-F0-9]{12}$/.test(item.code)
    && typeof item.name === "string" && item.name.trim().length > 0 && item.name.length <= 100
    && typeof item.phone === "string" && item.phone.trim().length > 0 && item.phone.length <= 25
    && typeof item.address === "string" && item.address.trim().length > 0 && item.address.length <= 400
    && typeof item.problem === "string" && item.problem.trim().length > 0 && item.problem.length <= 1500
    && (item.mode === "workshop" || item.mode === "visit")
    && (item.mode !== "visit" || item.email.length > 0);
}
