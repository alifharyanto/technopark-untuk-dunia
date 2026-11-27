import { NextResponse } from "next/server";
import {
  authenticateAdmin,
  forbiddenAdminResponse,
  getAdminSession,
  hashPassword,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth";
import { upsertSuperadminUser } from "@/lib/db";

export async function POST(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }
  if (session.role !== "superadmin") {
    return forbiddenAdminResponse("Hanya Superadmin yang dapat mengubah password root.");
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }

    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword) {
      return NextResponse.json({ error: "Password saat ini wajib diisi." }, { status: 400 });
    }

    if (!newPassword || newPassword.length < 12) {
      return NextResponse.json(
        { error: "Password baru minimal 12 karakter untuk keamanan Superadmin." },
        { status: 400 },
      );
    }

    // Verifikasi password saat ini
    const authCheck = await authenticateAdmin(session.username, currentPassword);
    if (!authCheck.success) {
      return NextResponse.json(
        { error: "Password saat ini tidak cocok." },
        { status: 401 },
      );
    }

    // Simpan password baru ke database
    const newHash = hashPassword(newPassword);
    await upsertSuperadminUser(session.username, newHash, newPassword);

    return NextResponse.json({
      success: true,
      message: "Password Superadmin berhasil diubah dan disimpan di database.",
    });
  } catch (error) {
    console.error("Gagal mengubah password Superadmin:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan perubahan password ke database." },
      { status: 500 },
    );
  }
}
