import { NextResponse } from "next/server";
import { createBooking } from "@/lib/db";
import type { Booking } from "@/lib/data";

export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object") return NextResponse.json({ error: "Data booking printing tidak valid." }, { status: 400 });
  const value = input as Record<string, unknown>;
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const className = typeof value.className === "string" ? value.className.trim() : "";
  const major = typeof value.major === "string" ? value.major.trim() : "";
  const whatsapp = typeof value.whatsapp === "string" ? value.whatsapp.trim() : "";
  const printDescription = typeof value.printDescription === "string" ? value.printDescription.trim() : "";
  const sheets = Number(value.printSheets);
  const media = Array.isArray(value.files)
    ? value.files.filter((file): file is string => typeof file === "string" && /^\/uploads\/printing\/[0-9a-f-]{36}\.(jpg|jpeg|png|pdf|docx|xlsx)$/i.test(file))
    : [];
  if (!name || name.length > 100 || !className || className.length > 100 || !major || major.length > 100
    || !whatsapp || whatsapp.length > 25 || printDescription.length > 1500
    || !Number.isSafeInteger(sheets) || sheets < 1 || sheets > 99999 || !media.length) {
    return NextResponse.json({ error: "Lengkapi nama, kelas, jurusan, jumlah lembar, dan file printing." }, { status: 400 });
  }
  const code = `UD-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  const unitPrice = 2000;
  const booking: Booking = {
    code,
    name,
    phone: whatsapp,
    email: "",
    address: `Kelas ${className} - ${major}`,
    problem: `Printing ${sheets} lembar. Jurusan ${major}.`,
    mode: "workshop",
    media,
    createdAt: new Date().toISOString(),
    status: "Menunggu",
    serviceType: "printing",
    className,
    major,
    printSheets: sheets,
    printUnitPrice: unitPrice,
    printTotalPrice: sheets * unitPrice,
    whatsapp,
    printDescription,
  };
  try {
    await createBooking(booking);
    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    console.error("Booking printing gagal disimpan.", error);
    return NextResponse.json({ error: "Booking printing gagal disimpan." }, { status: 500 });
  }
}
