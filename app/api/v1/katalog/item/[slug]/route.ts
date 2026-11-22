import { NextResponse } from "next/server";
import { findCatalogItemBySlug } from "@/lib/db";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const item = await findCatalogItemBySlug(slug);
    if (!item) return NextResponse.json({ error: "Item katalog tidak ditemukan." }, { status: 404 });
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Database MySQL belum siap." }, { status: 503 });
  }
}
