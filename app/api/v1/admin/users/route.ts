import { NextResponse } from "next/server";
import {
  ADMIN_PERMISSIONS,
  forbiddenAdminResponse,
  getAdminSession,
  hashPassword,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth";
import {
  createAdminUser,
  getAdminUserByUsername,
  listAdminUsers,
} from "@/lib/db";

export async function GET(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }
  if (session.role !== "superadmin") {
    return forbiddenAdminResponse("Kelola akun hanya dapat diakses oleh Superadmin.");
  }

  try {
    const users = await listAdminUsers();
    return NextResponse.json({
      users,
      availablePermissions: ADMIN_PERMISSIONS,
    });
  } catch (error) {
    console.error("Gagal mengambil daftar akun admin:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar akun admin dari database." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }
  if (session.role !== "superadmin") {
    return forbiddenAdminResponse("Hanya Superadmin yang dapat membuat akun admin baru.");
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }

    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const className = typeof body.className === "string" ? body.className.trim() : "";
    const permissions = Array.isArray(body.permissions)
      ? body.permissions.filter((p: unknown): p is string => typeof p === "string")
      : [];

    if (!username || username.length < 3 || username.length > 50) {
      return NextResponse.json(
        { error: "Username minimal 3 karakter dan maksimal 50 karakter (tanpa spasi aneh)." },
        { status: 400 },
      );
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
      return NextResponse.json(
        { error: "Username hanya boleh memuat huruf, angka, titik, strip (-), dan garis bawah (_)." },
        { status: 400 },
      );
    }

    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: "Password admin baru minimal 8 karakter." },
        { status: 400 },
      );
    }

    if (!className) {
      return NextResponse.json(
        { error: "Nama kelas (misal: XII RPL 1) wajib diisi untuk Admin Tefa." },
        { status: 400 },
      );
    }

    // Cek duplikasi username
    const existing = await getAdminUserByUsername(username);
    if (existing) {
      return NextResponse.json(
        { error: `Username "${username}" sudah digunakan.` },
        { status: 409 },
      );
    }

    const passwordHash = hashPassword(password);
    const createdUser = await createAdminUser({
      username,
      passwordHash,
      passwordPlain: password,
      role: "admin_tefa",
      className,
      status: "active",
      permissions,
    });

    return NextResponse.json({
      success: true,
      message: `Akun admin untuk "${username}" (${className}) berhasil dibuat.`,
      user: createdUser,
    }, { status: 201 });
  } catch (error) {
    console.error("Gagal membuat akun admin baru:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan akun admin ke database." },
      { status: 500 },
    );
  }
}
