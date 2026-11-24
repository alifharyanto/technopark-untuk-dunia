import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { findCatalogOrder, updateCatalogOrder, updateCatalogOrderStatus } from "@/lib/db";
import type { CatalogOrder } from "@/lib/data";

type RouteContext = { params: Promise<{ code: string }> };

export async function GET(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const { code } = await context.params;
  const order = await findCatalogOrder(code);
  if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  return NextResponse.json(order);
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const { code } = await context.params;
  const body = await request.json() as { status?: CatalogOrder["status"] };
  if (!body.status || !["Menunggu", "Diproses", "Selesai", "Dibatalkan"].includes(body.status)) {
    return NextResponse.json({ error: "Status pesanan tidak valid." }, { status: 400 });
  }
  if (!await updateCatalogOrderStatus(code, body.status)) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}

export async function PUT(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object") {
    return NextResponse.json({ error: "Data pesanan tidak valid." }, { status: 400 });
  }
  const values = input as Record<string, unknown>;
  const name = typeof values.name === "string" ? values.name.trim() : "";
  const phone = typeof values.phone === "string" ? values.phone.trim() : "";
  const address = typeof values.address === "string" ? values.address.trim() : "";
  const note = typeof values.note === "string" ? values.note.trim() : "";
  if (!name || name.length > 100 || !phone || phone.length > 25 || !address || address.length > 400 || note.length > 1500) {
    return NextResponse.json({ error: "Nama, nomor telepon, alamat, atau catatan tidak valid." }, { status: 400 });
  }
  const { code } = await context.params;
  const order = await updateCatalogOrder(code, { name, phone, address, note });
  if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  return NextResponse.json(order);
}
