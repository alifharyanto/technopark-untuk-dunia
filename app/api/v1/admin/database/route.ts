import { NextResponse } from "next/server";
import {
  authenticateAdmin,
  forbiddenAdminResponse,
  getAdminSession,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth";
import { getDatabaseStorageStats, wipeDatabaseData } from "@/lib/db";

export async function GET(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }
  if (session.role !== "superadmin") {
    return forbiddenAdminResponse("Informasi penyimpanan database hanya dapat diakses oleh Superadmin.");
  }

  try {
    const stats = await getDatabaseStorageStats();
    return NextResponse.json({ stats });
  } catch (error) {
    console.error("Gagal mendapatkan status penyimpanan database:", error);
    return NextResponse.json(
      { error: "Gagal mengambil metrik penyimpanan database hosting." },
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
    return forbiddenAdminResponse("Operasi penghapusan seluruh data hanya dapat dilakukan oleh Superadmin.");
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }

    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const confirmCheckbox = Boolean(body.confirmCheckbox);

    if (!confirmCheckbox) {
      return NextResponse.json(
        { error: "Anda harus mencentang persetujuan penghapusan data terlebih dahulu." },
        { status: 400 },
      );
    }

    if (!username || username !== session.username) {
      return NextResponse.json(
        { error: "Username konfirmasi tidak cocok dengan akun Superadmin yang sedang login." },
        { status: 400 },
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: "Password konfirmasi Superadmin wajib diisi." },
        { status: 400 },
      );
    }

    // Verifikasi password Superadmin
    const authCheck = await authenticateAdmin(username, password);
    if (!authCheck.success) {
      return NextResponse.json(
        { error: "Password konfirmasi Superadmin salah. Operasi dibatalkan demi keamanan." },
        { status: 401 },
      );
    }

    // Jalankan pembersihan data tabel operasional
    const wipeResult = await wipeDatabaseData();

    return NextResponse.json({
      success: true,
      message: `Seluruh data operasional (${wipeResult.affectedTables.length} tabel) telah dibersihkan. Akun admin tetap dipertahankan.`,
      result: wipeResult,
    });
  } catch (error) {
    console.error("Gagal menjalankan pembersihan data database:", error);
    return NextResponse.json(
      { error: "Gagal menghapus data database: " + (error instanceof Error ? error.message : "Terjadi kesalahan internal.") },
      { status: 500 },
    );
  }
}
