export {};
import { connection, NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { getDashboardSummary } from "@/lib/db";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  await connection();
  try {
    return NextResponse.json(await getDashboardSummary());
  } catch {
    return NextResponse.json({ error: "Database MySQL belum siap. Periksa server dan konfigurasi lokal." }, { status: 503 });
  }
}