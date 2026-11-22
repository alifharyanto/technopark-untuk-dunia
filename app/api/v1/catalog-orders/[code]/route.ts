import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { findCatalogOrder, updateCatalogOrderStatus } from "@/lib/db";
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
