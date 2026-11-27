import { NextResponse } from "next/server";
import {
  forbiddenAdminResponse,
  getAdminSession,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth";
import { executeRawAdminQuery } from "@/lib/db";

export async function POST(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }
  if (session.role !== "superadmin") {
    return forbiddenAdminResponse("SQL Editor hanya dapat diakses oleh Superadmin.");
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }

    const query = typeof body.query === "string" ? body.query.trim() : "";
    if (!query) {
      return NextResponse.json({ error: "Query SQL tidak boleh kosong." }, { status: 400 });
    }

    const result = await executeRawAdminQuery(query);
    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    console.error("Gagal mengeksekusi SQL query:", error);
    const message = error?.message || "Terjadi kesalahan saat mengeksekusi query SQL.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 },
    );
  }
}
