"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Download, FileSpreadsheet, LoaderCircle, RotateCcw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatRupiah, type Booking, type CatalogOrder } from "@/lib/data";
import { fetchBookings, fetchCatalogOrders } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type ReportKind = "booking" | "order";
type Granularity = "day" | "week" | "month" | "year";
type Preset = "today" | "last7" | "last30" | "thisMonth" | "lastMonth" | "thisQuarter" | "thisYear" | "lastYear" | "custom";

const GRANULARITIES: { value: Granularity; label: string }[] = [
  { value: "day", label: "Harian" },
  { value: "week", label: "Mingguan" },
  { value: "month", label: "Bulanan" },
  { value: "year", label: "Tahunan" },
];

const PRESETS: { value: Preset; label: string }[] = [
  { value: "today", label: "Hari ini" },
  { value: "last7", label: "7 hari terakhir" },
  { value: "last30", label: "30 hari terakhir" },
  { value: "thisMonth", label: "Bulan ini" },
  { value: "lastMonth", label: "Bulan lalu" },
  { value: "thisQuarter", label: "Kuartal ini" },
  { value: "thisYear", label: "Tahun ini" },
  { value: "lastYear", label: "Tahun lalu" },
  { value: "custom", label: "Kustom" },
];

function todayValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(value: string, amount: number) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + amount);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function presetRange(preset: Preset) {
  const today = todayValue();
  const year = Number(today.slice(0, 4));
  if (preset === "today") return { from: today, to: today };
  if (preset === "last7") return { from: addDays(today, -6), to: today };
  if (preset === "last30") return { from: addDays(today, -29), to: today };
  if (preset === "thisMonth") return { from: `${today.slice(0, 7)}-01`, to: today };
  if (preset === "lastMonth") {
    const first = new Date(year, Number(today.slice(5, 7)) - 2, 1);
    const last = new Date(year, Number(today.slice(5, 7)) - 1, 0);
    return {
      from: `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, "0")}-01`,
      to: `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, "0")}-${String(last.getDate()).padStart(2, "0")}`,
    };
  }
  if (preset === "thisQuarter") {
    const month = Number(today.slice(5, 7));
    return { from: `${year}-${String(Math.floor((month - 1) / 3) * 3 + 1).padStart(2, "0")}-01`, to: today };
  }
  if (preset === "lastYear") return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` };
  if (preset === "thisYear") return { from: `${year}-01-01`, to: today };
  return null;
}

function validRange(from: string, to: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) && from <= to;
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

function formatRangeDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function periodKey(value: string, granularity: Granularity) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  if (granularity === "day") return date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  if (granularity === "month") return date.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  if (granularity === "year") return String(date.getFullYear());
  const start = new Date(date);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return `Minggu ${start.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}`;
}

export function AdminServiceReports({ kind }: { kind: ReportKind }) {
  const [from, setFrom] = useState(`${todayValue().slice(0, 7)}-01`);
  const [to, setTo] = useState(todayValue);
  const [preset, setPreset] = useState<Preset>("thisMonth");
  const [granularity, setGranularity] = useState<Granularity>("month");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<CatalogOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    Promise.all([fetchBookings(), fetchCatalogOrders()])
      .then(([nextBookings, nextOrders]) => { setBookings(nextBookings); setOrders(nextOrders); setError(""); })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Laporan gagal dimuat."))
      .finally(() => setLoading(false));
  }, []);

  const rangeValid = validRange(from, to);
  const filtered = useMemo(() => {
    if (!rangeValid) return [];
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T23:59:59.999`);
    const source = kind === "booking" ? bookings : orders;
    return source.filter((item) => {
      const date = new Date(item.createdAt);
      return date >= start && date <= end;
    });
  }, [bookings, orders, from, to, kind, rangeValid]);

  const chartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of filtered) {
      const key = periodKey(item.createdAt, granularity);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, count]) => ({ label, count }));
  }, [filtered, granularity]);

  const orderTotal = kind === "order" ? (filtered as CatalogOrder[]).reduce((sum, item) => sum + item.totalPrice, 0) : 0;
  const orderQuantity = kind === "order" ? (filtered as CatalogOrder[]).reduce((sum, item) => sum + item.quantity, 0) : 0;
  const waiting = kind === "booking"
    ? (filtered as Booking[]).filter((item) => item.status === "Menunggu").length
    : (filtered as CatalogOrder[]).filter((item) => item.status === "Menunggu").length;
  const completed = kind === "booking"
    ? (filtered as Booking[]).filter((item) => item.status === "Selesai").length
    : (filtered as CatalogOrder[]).filter((item) => item.status === "Selesai").length;
  const title = kind === "booking" ? "Laporan booking" : "Laporan pesanan";

  function updatePreset(next: Preset) {
    setPreset(next);
    if (next !== "custom") {
      const range = presetRange(next);
      if (range) { setFrom(range.from); setTo(range.to); }
    }
  }

  function resetFilters() {
    const today = todayValue();
    setPreset("thisMonth");
    setFrom(`${today.slice(0, 7)}-01`);
    setTo(today);
    setGranularity("month");
  }

  async function exportExcel() {
    setExporting(true);
    setExportError("");
    try {
      const query = new URLSearchParams({ kind, granularity, from, to });
      const response = await fetch(`/api/reports/service?${query.toString()}`, { method: "POST" });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? "Ekspor laporan gagal.");
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      const filename = match?.[1] ?? `${kind}-report.xlsx`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setExportOpen(false);
    } catch (reason) {
      setExportError(reason instanceof Error ? reason.message : "Ekspor laporan gagal.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="admin-report-section" aria-label={title}>
      <PageHeader breadcrumb="Service" title={title} description={kind === "booking" ? "Rekap permintaan service berdasarkan periode tanggal." : "Rekap pembelian katalog berdasarkan periode tanggal."} actions={
        <Dialog open={exportOpen} onOpenChange={(open) => { setExportOpen(open); if (!open) setExportError(""); }}>
          <DialogTrigger render={<Button type="button" variant="outline" className="report-export-button" disabled={!rangeValid || loading} />}>
            <Download size={16} />Ekspor
          </DialogTrigger>
          <DialogContent className="report-export-dialog">
            <DialogHeader><DialogTitle>Ekspor laporan Excel</DialogTitle><DialogDescription>File berisi rekap dan detail berdasarkan filter laporan saat ini.</DialogDescription></DialogHeader>
            <dl className="report-export-summary">
              <div><dt>Rentang tanggal</dt><dd>{from} – {to}</dd></div>
              <div><dt>Granularitas</dt><dd>{GRANULARITIES.find((item) => item.value === granularity)?.label}</dd></div>
              <div><dt>Jumlah data</dt><dd>{filtered.length} baris</dd></div>
            </dl>
            {exportError && <p className="report-inline-error" role="alert">{exportError}</p>}
            <DialogFooter className="report-export-footer">
              <Button type="button" variant="outline" onClick={() => setExportOpen(false)} disabled={exporting}>Batal</Button>
              <Button type="button" className="report-primary-button" onClick={() => void exportExcel()} disabled={exporting || loading}>
                {exporting ? <><LoaderCircle size={16} className="report-spinner" />Menyiapkan file...</> : <><FileSpreadsheet size={16} />Unduh .xlsx</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      } />

      <div className="report-toolbar" aria-label="Filter laporan">
        <label className="report-select-control"><span className="report-control-label">Rentang</span><select value={preset} onChange={(event) => updatePreset(event.target.value as Preset)}>{PRESETS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        {preset === "custom" && <div className="report-date-range">
          <label><span className="report-control-label">Dari</span><input type="date" value={from} onChange={(event) => { setPreset("custom"); setFrom(event.target.value); }} /></label>
          <label><span className="report-control-label">Sampai</span><input type="date" value={to} onChange={(event) => { setPreset("custom"); setTo(event.target.value); }} /></label>
        </div>}
        {(preset !== "thisMonth" || granularity !== "month") && <Button type="button" variant="ghost" size="sm" className="report-reset-button" onClick={resetFilters}><RotateCcw size={14} />Reset</Button>}
      </div>

      {!rangeValid && <div className="report-inline-error" role="alert">Tanggal akhir harus sama dengan atau setelah tanggal awal.</div>}
      {error && <div className="report-inline-error" role="alert">{error}</div>}
      {rangeValid && loading ? (
        <div className="report-kpi-grid"><Skeleton className="report-kpi-skeleton report-kpi-skeleton-primary" /><Skeleton className="report-kpi-skeleton" /><Skeleton className="report-kpi-skeleton" /><Skeleton className="report-kpi-skeleton" /></div>
      ) : rangeValid ? (
        <>
          <div className="report-kpi-grid">
            <article className="report-kpi report-kpi-primary positive"><div className="report-kpi-heading"><span>{kind === "booking" ? "Total booking" : "Total pesanan"}</span></div><strong className="report-kpi-value">{filtered.length}</strong><span className="report-kpi-detail">Pada rentang terpilih</span></article>
            {kind === "booking" ? (
              <><article className="report-kpi"><div className="report-kpi-heading"><span>Menunggu</span></div><strong className="report-kpi-value">{waiting}</strong><span className="report-kpi-detail">Belum ditangani</span></article><article className="report-kpi"><div className="report-kpi-heading"><span>Selesai</span></div><strong className="report-kpi-value">{completed}</strong><span className="report-kpi-detail">Sudah ditangani</span></article></>
            ) : (
              <><article className="report-kpi"><div className="report-kpi-heading"><span>Nilai pesanan</span></div><strong className="report-kpi-value">{formatRupiah(orderTotal)}</strong><span className="report-kpi-detail">Total pembelian</span></article><article className="report-kpi"><div className="report-kpi-heading"><span>Jumlah item</span></div><strong className="report-kpi-value">{orderQuantity}</strong><span className="report-kpi-detail">Unit dalam rentang ini</span></article></>
            )}
            <article className="report-kpi"><div className="report-kpi-heading"><span>Status menunggu</span></div><strong className="report-kpi-value">{waiting}</strong><span className="report-kpi-detail">Perlu tindakan</span></article>
          </div>

          <section className="admin-panel report-chart-card">
            <header className="report-panel-heading"><div><h3>Tren {kind === "booking" ? "booking" : "pesanan"}</h3><p>Jumlah data masuk per periode.</p></div></header>
            {filtered.length ? <div className="report-chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid vertical={false} stroke="var(--admin-border)" strokeDasharray="3 4" /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "var(--admin-muted)", fontSize: 12 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "var(--admin-muted)", fontSize: 12 }} /><Tooltip cursor={{ fill: "var(--admin-hover)" }} /><Bar dataKey="count" name={kind === "booking" ? "Booking" : "Pesanan"} fill="var(--admin-accent)" radius={[4, 4, 0, 0]} maxBarSize={32} /></BarChart></ResponsiveContainer></div> : <div className="report-empty-loading"><CalendarDays size={20} /><p>Belum ada data di rentang ini.</p></div>}
          </section>

          <section className="admin-panel report-period-panel">
            <header className="report-panel-heading">
              <div>
                <h3>Detail {kind === "booking" ? "booking" : "pesanan"}</h3>
                <p>Rekap periode {formatRangeDate(from)} – {formatRangeDate(to)}</p>
              </div>
            </header>
            <div className="report-period-scroll"><table className="report-period-table">
              {kind === "booking" ? <>
                <thead><tr><th>Nama</th><th>Waktu</th><th>Metode service</th><th>Permasalahan</th></tr></thead>
                <tbody>{(filtered as Booking[]).map((item) => <tr key={item.code}><td>{item.name}</td><td>{formatDateTime(item.createdAt)}</td><td>{item.mode === "visit" ? "Teknisi ke lokasi" : "Antar ke workshop"}</td><td>{item.problem}</td></tr>)}</tbody>
              </> : <>
                <thead><tr><th>Nama pembeli</th><th>Produk</th><th>Harga</th><th>Jumlah</th><th>Total</th><th>Waktu pemesanan</th></tr></thead>
                <tbody>{(filtered as CatalogOrder[]).map((item) => <tr key={item.code}><td>{item.name}</td><td>{item.itemName}</td><td>{formatRupiah(item.unitPrice)}</td><td>{item.quantity}</td><td>{formatRupiah(item.totalPrice)}</td><td>{formatDateTime(item.createdAt)}</td></tr>)}</tbody>
              </>}
            </table></div>
          </section>
        </>
      ) : null}
    </section>
  );
}
