import { NextResponse } from "next/server";
import {
  authenticateAdmin,
  createAdminSession,
  getClientIp,
  setAdminSessionCookie,
} from "@/lib/admin-auth";
import { isLoginIpBlocked, recordAdminLogin } from "@/lib/db";

export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => null);
  const values = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const username = typeof values.username === "string" ? values.username.trim().slice(0, 100) : "";
  const password = typeof values.password === "string" && values.password.length <= 256 ? values.password : "";
  const ipAddress = getClientIp(request);
  const userAgent = request.headers.get("user-agent") ?? "";

  try {
    if (await isLoginIpBlocked(ipAddress)) {
      await recordAdminLogin({ username, ipAddress, userAgent, success: false });
      return NextResponse.json({ error: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit." }, { status: 429 });
    }

    const success = username.length > 0 && password.length > 0 && await authenticateAdmin(username, password);
    await recordAdminLogin({ username, ipAddress, userAgent, success });
    if (!success) {
      return NextResponse.json({ error: "Username atau password tidak benar." }, { status: 401 });
    }

    const session = createAdminSession(username);
    const response = NextResponse.json({ success: true });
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