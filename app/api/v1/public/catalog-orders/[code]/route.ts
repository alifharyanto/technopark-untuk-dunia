import { NextResponse } from "next/server";
import { findCatalogOrder } from "@/lib/db";

type RouteContext = { params: Promise<{ code: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { code } = await context.params;
  const order = await findCatalogOrder(code);
  if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  return NextResponse.json(order);
}
