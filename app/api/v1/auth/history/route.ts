import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { listAdminLoginHistory } from "@/lib/db";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  try {
    return NextResponse.json(await listAdminLoginHistory());
  } catch (error) {
    console.error("Riwayat login admin gagal dimuat.", error);
    return NextResponse.json({ error: "Riwayat login tidak dapat dimuat dari database." }, { status: 503 });
  }
}
