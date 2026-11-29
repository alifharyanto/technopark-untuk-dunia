import { NextResponse } from "next/server";
import { getAdminSession, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { getShiftWhatsAppPhone, setAppSetting } from "@/lib/db";

export async function GET(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }
  const phone = await getShiftWhatsAppPhone();
  return NextResponse.json({ phone });
}

export async function POST(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }

  const input: unknown = await request.json().catch(() => null);
  const values = input && typeof input === "object" ? input as Record<string, unknown> : {};
  let phone = typeof values.phone === "string" ? values.phone.trim() : "";

  // Normalize phone number (convert 08... to 628...)
  phone = phone.replace(/[^0-9]/g, "");
  if (phone.startsWith("0")) {
    phone = "62" + phone.slice(1);
  }

  if (!phone || phone.length < 9 || phone.length > 20) {
    return NextResponse.json(
      { error: "Nomor WhatsApp wajib diisi dengan format nomor yang valid (minimal 9 digit)." },
      { status: 400 },
    );
  }

  await setAppSetting("admin_whatsapp_phone", phone);
  return NextResponse.json({ success: true, phone });
}
