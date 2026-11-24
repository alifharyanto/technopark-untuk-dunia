import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { listBookings, listCatalogOrders } from "@/lib/db";

function safeText(value: unknown) {
  const text = String(value ?? "");
  return /^[\s\uFEFF]*[=+\-@]/.test(text) ? `'${text}` : text;
}

function parseDate(value: string | null) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function periodLabel(value: string, granularity: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  if (granularity === "day") return date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  if (granularity === "month") return date.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  if (granularity === "year") return String(date.getFullYear());
  const start = new Date(date);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return `Minggu ${start.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}`;
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const from = parseDate(url.searchParams.get("from"));
  const to = parseDate(url.searchParams.get("to"));
  const granularity = ["day", "week", "month", "year"].includes(url.searchParams.get("granularity") ?? "") ? url.searchParams.get("granularity")! : "day";
  if ((kind !== "booking" && kind !== "order") || !from || !to || from > to) {
    return NextResponse.json({ error: "Jenis laporan atau rentang tanggal tidak valid." }, { status: 400 });
  }

  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Sistem Untuk Dunia";
    workbook.created = new Date();
    const detail = workbook.addWorksheet(kind === "booking" ? "Laporan Booking" : "Laporan Pesanan");
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T23:59:59.999`);
    const rekap = workbook.addWorksheet("Rekap");
    rekap.columns = [{ header: "Periode", key: "period", width: 24 }, { header: "Jumlah", key: "count", width: 12 }];
    rekap.views = [{ state: "frozen", ySplit: 1 }];
    rekap.getRow(1).font = { bold: true };
    rekap.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E5E4" } };

    if (kind === "booking") {
      const rows = (await listBookings()).filter((item) => {
        const date = new Date(item.createdAt);
        return date >= start && date <= end;
      });
      detail.columns = [
        { header: "Nama", key: "name", width: 24 },
        { header: "Waktu", key: "createdAt", width: 22 },
        { header: "Metode Service", key: "mode", width: 22 },
        { header: "Permasalahan", key: "problem", width: 50 },
      ];
      for (const item of rows) {
        detail.addRow({
          name: safeText(item.name),
          createdAt: new Date(item.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }),
          mode: item.mode === "visit" ? "Teknisi ke lokasi" : "Antar ke workshop",
          problem: safeText(item.problem),
        });
      }
      const counts = new Map<string, number>();
      for (const item of rows) {
        const key = periodLabel(item.createdAt, granularity);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      for (const [period, count] of counts) rekap.addRow({ period, count });
    } else {
      const rows = (await listCatalogOrders()).filter((item) => {
        const date = new Date(item.createdAt);
        return date >= start && date <= end;
      });
      detail.columns = [
        { header: "Nama Pembeli", key: "name", width: 24 },
        { header: "Produk", key: "itemName", width: 28 },
        { header: "Harga Satuan", key: "unitPrice", width: 18 },
        { header: "Jumlah Pembelian", key: "quantity", width: 18 },
        { header: "Total", key: "totalPrice", width: 18 },
        { header: "Waktu Pemesanan", key: "createdAt", width: 22 },
      ];
      for (const item of rows) {
        detail.addRow({
          name: safeText(item.name),
          itemName: safeText(item.itemName),
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          totalPrice: item.totalPrice,
          createdAt: new Date(item.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }),
        });
      }
      const counts = new Map<string, number>();
      for (const item of rows) {
        const key = periodLabel(item.createdAt, granularity);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      for (const [period, count] of counts) rekap.addRow({ period, count });
      detail.getColumn("unitPrice").numFmt = '"Rp" #,##0';
      detail.getColumn("totalPrice").numFmt = '"Rp" #,##0';
    }

    detail.views = [{ state: "frozen", ySplit: 1 }];
    detail.getRow(1).font = { bold: true };
    detail.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E5E4" } };

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `${kind === "booking" ? "laporan-booking" : "laporan-pesanan"}-${from}-${to}.xlsx`;
    return new Response(buffer as ArrayBuffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Laporan service gagal diekspor.", error);
    return NextResponse.json({ error: "Laporan gagal disiapkan dari database." }, { status: 503 });
  }
}
