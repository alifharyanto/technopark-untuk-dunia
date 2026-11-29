import { NextResponse } from "next/server";
import {
  authenticateAdmin,
  createAdminSession,
  getClientIp,
  setAdminSessionCookie,
} from "@/lib/admin-auth";
import {
  getAdminNotificationPhone,
  isLoginIpBlocked,
  recordAdminLogin,
  setAppSetting,
} from "@/lib/db";

export async function GET() {
  const phone = await getAdminNotificationPhone();
  return NextResponse.json({ phone });
}

export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => null);
  const values = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const username = typeof values.username === "string" ? values.username.trim().slice(0, 100) : "";
  const password = typeof values.password === "string" && values.password.length <= 256 ? values.password : "";
  const phone = typeof values.phone === "string" ? values.phone.trim().slice(0, 25) : "";
  const ipAddress = getClientIp(request);
  const userAgent = request.headers.get("user-agent") ?? "";

  try {
    if (await isLoginIpBlocked(ipAddress)) {
      await recordAdminLogin({ username, ipAddress, userAgent, success: false });
      return NextResponse.json({ error: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit." }, { status: 429 });
    }

    if (!username || !password) {
      await recordAdminLogin({ username, ipAddress, userAgent, success: false });
      return NextResponse.json({ error: "Username dan password wajib diisi." }, { status: 400 });
    }

    const authResult = await authenticateAdmin(username, password);
    await recordAdminLogin({ username, ipAddress, userAgent, success: authResult.success });

    if (!authResult.success) {
      if (authResult.blocked) {
        return NextResponse.json({ error: authResult.message || "Akun ini telah diblokir." }, { status: 403 });
      }
      return NextResponse.json({ error: authResult.message || "Username atau password tidak benar." }, { status: 401 });
    }

    if (phone) {
      await setAppSetting("admin_whatsapp_phone", phone);
    }

    const session = createAdminSession(authResult.user!);
    const response = NextResponse.json({
      success: true,
      user: authResult.user,
    });
    setAdminSessionCookie(response, session.token, session.maxAge);
    return response;
  } catch (error) {
    console.error("Login admin gagal diproses.", error);
    return NextResponse.json({
      error: error instanceof Error && error.message.includes("ADMIN_")
        ? error.message
        : "Login tidak dapat diproses. Periksa koneksi database lokal.",
    }, { status: 503 });
  }
}