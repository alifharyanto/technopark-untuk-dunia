import { NextResponse } from "next/server";
import { findBooking } from "@/lib/db";

type RouteContext = { params: Promise<{ code: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { code } = await context.params;
  const booking = await findBooking(code);
  if (!booking || booking.serviceType !== "printing") {
    return NextResponse.json({ error: "Booking printing tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json(booking);
}
