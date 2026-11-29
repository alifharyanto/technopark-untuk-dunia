import { NextResponse } from "next/server";
import {
  authenticateAdmin,
  getAdminSession,
  hashPassword,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth";
import {
  getAdminUserByUsername,
  updateAdminUser,
  upsertSuperadminUser,
} from "@/lib/db";

export async function POST(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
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

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Password baru minimal 6 karakter." },
        { status: 400 },
      );
    }

    if (session.role === "superadmin" && newPassword.length < 12) {
      return NextResponse.json(
        { error: "Password baru untuk Superadmin minimal 12 karakter." },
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

    const newHash = hashPassword(newPassword);

    if (session.role === "superadmin") {
      await upsertSuperadminUser(newHash, newPassword);
    } else {
      const user = await getAdminUserByUsername(session.username);
      if (!user) {
        return NextResponse.json({ error: "Data pengguna tidak ditemukan." }, { status: 404 });
      }
      await updateAdminUser(user.id, {
        passwordHash: newHash,
        passwordPlain: newPassword,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Password berhasil diperbarui. Gunakan password baru ini saat login berikutnya.",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Terjadi kesalahan saat mengubah password." },
      { status: 500 },
    );
  }
}
