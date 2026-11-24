import { NextResponse } from "next/server";
import { createCatalogOrder, findCatalogItem, listCatalogOrders } from "@/lib/db";
import { getClientIp, isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import type { CatalogOrder } from "@/lib/data";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  try {
    return NextResponse.json(await listCatalogOrders());
  } catch (error) {
    console.error("Pesanan katalog gagal dimuat.", error);
    return NextResponse.json({ error: "Pesanan katalog gagal dimuat." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Partial<CatalogOrder>;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const address = "Ambil di toko: JL. Camat Kanang No.13, Pabuaran, Bojonggede";
    const note = typeof body.note === "string" ? body.note.trim() : "";
    const quantity = Number(body.quantity);
    const catalogId = typeof body.catalogId === "string" ? body.catalogId : "";
    if (!name || name.length > 100 || !phone || phone.length > 25) {
      return NextResponse.json({ error: "Lengkapi nama dan nomor telepon." }, { status: 400 });
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999) {
      return NextResponse.json({ error: "Jumlah pesanan tidak valid." }, { status: 400 });
    }
    const item = await findCatalogItem(catalogId);
    if (!item) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    if (item.category !== "Produk") return NextResponse.json({ error: "Layanan ini dipesan melalui booking service." }, { status: 400 });
    if (item.stock < quantity) return NextResponse.json({ error: "Stok tidak mencukupi untuk jumlah pesanan ini." }, { status: 409 });
    const code = `UDO-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`;
    const order: CatalogOrder = {
      code,
      catalogId: item.id,
      itemName: item.name,
      quantity,
      unitPrice: item.price,
      totalPrice: item.price * quantity,
      name,
      phone,
      address,
      note,
      paymentMethod: "Bayar di tempat",
      status: "Menunggu",
      createdAt: new Date().toISOString(),
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent")?.slice(0, 512) ?? "",
    };
    await createCatalogOrder(order);
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Pesanan gagal dibuat." }, { status: 500 });
  }
}
