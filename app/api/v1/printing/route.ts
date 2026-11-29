import { NextResponse } from "next/server";
import { createBooking, formatWhatsAppPhone, getAdminNotificationPhone } from "@/lib/db";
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
  const rawColorMode = typeof value.colorMode === "string" ? value.colorMode.trim() : "Berwarna";
  const colorMode = rawColorMode === "Tidak Berwarna" ? "Tidak Berwarna" : rawColorMode === "Campuran" ? "Campuran" : "Berwarna";
  const media = Array.isArray(value.files)
    ? value.files.filter((file): file is string => typeof file === "string" && /^\/uploads\/printing\/[0-9a-f-]{36}\.(jpg|jpeg|png|pdf|docx|xlsx)$/i.test(file))
    : [];
  if (!name || name.length > 100 || !className || className.length > 100 || !major || major.length > 100
    || whatsapp.length > 25 || printDescription.length > 1500
    || !Number.isSafeInteger(sheets) || sheets < 1 || sheets > 99999) {
    return NextResponse.json({ error: "Lengkapi nama, kelas, jurusan, dan jumlah lembar printing." }, { status: 400 });
  }
  const code = `UD-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  
  const clientTotalPrice = Number(value.printTotalPrice);
  const defaultUnitPrice = colorMode === "Tidak Berwarna" ? 1000 : 2000;
  const totalPrice = Number.isSafeInteger(clientTotalPrice) && clientTotalPrice > 0
    ? clientTotalPrice
    : sheets * defaultUnitPrice;
  const unitPrice = sheets > 0 ? Math.round(totalPrice / sheets) : defaultUnitPrice;

  const booking: Booking = {
    code,
    name,
    phone: whatsapp,
    email: "",
    address: `Kelas ${className} - ${major}`,
    problem: `Printing ${sheets} lembar (${colorMode}). Jurusan ${major}.`,
    mode: "workshop",
    media,
    createdAt: new Date().toISOString(),
    status: "Menunggu",
    serviceType: "printing",
    className,
    major,
    printSheets: sheets,
    printUnitPrice: unitPrice,
    printTotalPrice: totalPrice,
    colorMode,
    whatsapp,
    printDescription,
  };
  try {
    await createBooking(booking);
    const adminPhone = await getAdminNotificationPhone();
    const formattedPhone = formatWhatsAppPhone(adminPhone);
    const waText = [
      `*Halo Admin Untuk Dunia, saya ingin konfirmasi pesanan printing baru:*`,
      ``,
      `📋 *Kode Pesanan:* ${booking.code}`,
      `👤 *Nama:* ${booking.name}`,
      `🏫 *Kelas / Jurusan:* ${className} - ${major}`,
      `📄 *Jumlah Lembar:* ${sheets} lembar (${colorMode})`,
      `💰 *Total Biaya:* Rp${totalPrice.toLocaleString("id-ID")}`,
      printDescription ? `📝 *Deskripsi / Rincian:* ${printDescription}` : null,
      ``,
      `📎 *Dokumen / file cetak akan saya kirimkan melalui chat ini.*`,
      ``,
      `Mohon segera diproses. Terima kasih!`,
    ].filter(Boolean).join("\n");

    const waUrl = formattedPhone ? `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodeURIComponent(waText)}` : "";
    return NextResponse.json({ ...booking, waUrl }, { status: 201 });
  } catch (error) {
    console.error("Booking printing gagal disimpan.", error);
    return NextResponse.json({ error: "Booking printing gagal disimpan." }, { status: 500 });
  }
}
