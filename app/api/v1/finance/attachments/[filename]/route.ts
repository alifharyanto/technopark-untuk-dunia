import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { hasFinanceAttachment } from "@/lib/db";
import { getFinanceAttachmentType, readFinanceAttachment } from "@/lib/finance-attachment";

type RouteContext = { params: Promise<{ filename: string }> };

export async function GET(request: Request, context: RouteContext) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const { filename } = await context.params;
  const type = getFinanceAttachmentType(filename);
  if (!type) return NextResponse.json({ error: "Lampiran tidak ditemukan." }, { status: 404 });

  try {
    if (!await hasFinanceAttachment(filename)) {
      return NextResponse.json({ error: "Lampiran tidak ditemukan." }, { status: 404 });
    }
    const bytes = await readFinanceAttachment(filename);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="bukti-transaksi.${type.extension}"`,
        "Content-Type": type.contentType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return NextResponse.json({ error: "File lampiran tidak tersedia di penyimpanan." }, { status: 404 });
    }
    console.error("Lampiran transaksi gagal dibaca.", error);
    return NextResponse.json({ error: "Lampiran gagal dibuka." }, { status: 500 });
  }
}
