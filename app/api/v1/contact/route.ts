import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { createContactMessage, listContactMessages } from "@/lib/db";
import type { ContactMessage } from "@/lib/data";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  try {
    return NextResponse.json(await listContactMessages());
  } catch (error) {
    console.error("Pesan kontak admin gagal dimuat.", error);
    return NextResponse.json({ error: "Pesan kontak tidak dapat dimuat dari database." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => null);
  if (!isContactMessageInput(input)) {
    return NextResponse.json({ error: "Periksa kembali nama, alamat email atau nomor WhatsApp, dan pesan Anda." }, { status: 400 });
  }
  try {
    const message = await createContactMessage({
      name: input.name.trim(),
      contactMethod: input.contactMethod,
      contactValue: input.contactValue.trim(),
      message: input.message.trim(),
    });
    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error("Pesan kontak gagal disimpan.", error);
    return NextResponse.json({ error: "Pesan gagal disimpan. Silakan coba lagi." }, { status: 503 });
  }
}

function isContactMessageInput(
  value: unknown,
): value is Pick<ContactMessage, "name" | "contactMethod" | "contactValue" | "message"> {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  if (
    typeof item.name !== "string"
    || item.name.trim().length === 0
    || item.name.length > 100
    || (item.contactMethod !== "email" && item.contactMethod !== "whatsapp")
    || typeof item.contactValue !== "string"
    || item.contactValue.trim().length === 0
    || item.contactValue.length > 160
    || typeof item.message !== "string"
    || item.message.trim().length === 0
    || item.message.length > 3000
  ) return false;

  if (item.contactMethod === "email") {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.contactValue.trim());
  }
  const phone = item.contactValue.trim();
  const digitCount = phone.replace(/\D/g, "").length;
  return /^\+?[\d\s()-]+$/.test(phone) && digitCount >= 8 && digitCount <= 15;
}
