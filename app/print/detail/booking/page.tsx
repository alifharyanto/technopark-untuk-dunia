"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronRight, FileText, LoaderCircle, MessageCircle, Palette, Paperclip, Printer, X } from "lucide-react";
import { Header, Footer } from "@/components/site";
import { addPrintingBooking } from "@/lib/api";
import { formatRupiah } from "@/lib/data";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type PrintingColorMode = "Berwarna" | "Tidak Berwarna";

interface PrintingSpecItem {
  id: string;
  sheets: number;
  colorMode: PrintingColorMode;
}

export default function PrintingBookingPage() {
  const router = useRouter();
  const [items, setItems] = useState<PrintingSpecItem[]>([
    { id: "spec-1", sheets: 1, colorMode: "Tidak Berwarna" },
  ]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get("new") === "1") {
      queueMicrotask(() => setCheckingSession(false));
      return;
    }

    try {
      const raw = localStorage.getItem("active_printing_booking");
      if (raw) {
        const parsed = JSON.parse(raw);
        const elapsed = Date.now() - (parsed.createdAtMs || 0);
        // Jika masih dalam rentang 15 menit dan ada kode pesanan, arahkan kembali ke sesi aktif
        if (parsed.code && elapsed < 15 * 60 * 1000) {
          router.replace(`/print/detail/booking/${encodeURIComponent(parsed.code)}`);
          return;
        } else {
          localStorage.removeItem("active_printing_booking");
        }
      }
    } catch {
      // Abaikan jika storage bermasalah
    }
    queueMicrotask(() => setCheckingSession(false));
  }, [router]);

  const totalSheets = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.sheets > 0 ? item.sheets : 1), 0);
  }, [items]);

  const totalColorSheets = useMemo(() => {
    return items
      .filter((item) => item.colorMode === "Berwarna")
      .reduce((sum, item) => sum + (item.sheets > 0 ? item.sheets : 1), 0);
  }, [items]);

  const totalBwSheets = useMemo(() => {
    return items
      .filter((item) => item.colorMode === "Tidak Berwarna")
      .reduce((sum, item) => sum + (item.sheets > 0 ? item.sheets : 1), 0);
  }, [items]);

  const total = useMemo(() => {
    return items.reduce((sum, item) => {
      const rate = item.colorMode === "Tidak Berwarna" ? 1000 : 2000;
      return sum + (item.sheets > 0 ? item.sheets : 1) * rate;
    }, 0);
  }, [items]);

  const overallColorMode: string = useMemo(() => {
    const hasColor = items.some((i) => i.colorMode === "Berwarna");
    const hasBw = items.some((i) => i.colorMode === "Tidak Berwarna");
    if (hasColor && hasBw) return "Campuran";
    if (hasBw) return "Tidak Berwarna";
    return "Berwarna";
  }, [items]);

  function updateColorMode(id: string, mode: PrintingColorMode) {
    setError("");
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, colorMode: mode } : item))
    );
  }

  function updateSheets(id: string, delta: number) {
    setItems((current) =>
      current.map((item) => {
        if (item.id === id) {
          const next = Math.max(1, Math.min(99999, item.sheets + delta));
          return { ...item, sheets: next };
        }
        return item;
      })
    );
  }

  function addItem() {
    setItems((current) => [
      ...current,
      {
        id: `spec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sheets: 1,
        colorMode: "Berwarna",
      },
    ]);
  }

  function removeItem(id: string) {
    if (items.length <= 1) return;
    setItems((current) => current.filter((item) => item.id !== id));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!items.length) {
      setError("Tentukan minimal satu rincian cetak.");
      return;
    }
    if (totalSheets < 1 || totalSheets > 99999) {
      setError("Jumlah lembar harus berupa angka antara 1 sampai 99.999.");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData(event.currentTarget);
      const rawDesc = String(form.get("printDescription") ?? "").trim();
      const perSpecDetails = items.length > 1
        ? items.map((item, idx) => `Pilihan ${idx + 1}: ${item.sheets} lbr (${item.colorMode})`).join(", ")
        : `${items[0].sheets} lbr (${items[0].colorMode})`;
      const printDescription = rawDesc
        ? `${rawDesc} | Rincian: ${perSpecDetails}`
        : `Rincian: ${perSpecDetails}`;

      const booking = await addPrintingBooking({
        name: String(form.get("name") ?? "").trim(),
        className: String(form.get("className") ?? "").trim(),
        major: String(form.get("major") ?? "").trim(),
        whatsapp: "",
        printDescription,
        printSheets: totalSheets,
        colorMode: overallColorMode,
        printUnitPrice: totalSheets > 0 ? Math.round(total / totalSheets) : (overallColorMode === "Tidak Berwarna" ? 1000 : 2000),
        printTotalPrice: total,
        files: [],
      });

      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("active_printing_booking", JSON.stringify({
            code: booking.code,
            createdAtMs: new Date(booking.createdAt).getTime(),
            status: booking.status,
          }));
        } catch {
          // ignore
        }
      }

      if (booking.waUrl) {
        window.location.href = booking.waUrl;
      } else {
        router.push(`/print/detail/booking/${encodeURIComponent(booking.code)}`);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Booking printing gagal dibuat.");
    } finally {
      setUploading(false);
    }
  }

  if (checkingSession) {
    return (
      <>
        <Header pathname="/print" />
        <main id="main-content" className="site-main site-container booking-page flex flex-col items-center justify-center py-24 text-center">
          <LoaderCircle size={28} className="animate-spin text-amber-500 mb-3" />
          <p className="text-sm font-medium text-slate-500">Memeriksa status antrean printing...</p>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header pathname="/print" />
      <main id="main-content" className="site-main site-container booking-page">
        <div className="breadcrumb"><Link href="/">Beranda</Link><ChevronRight size={14} /><Link href="/katalog">Layanan</Link><ChevronRight size={14} /><span>Printing</span></div>
        <div className="booking-layout">
          <aside className="booking-aside">
            <h1>Printing mudah,<br /><span>kirim lewat WA.</span></h1>
            <p>Tentukan rincian cetak Anda, lalu kirimkan file dokumen atau gambar langsung melalui WhatsApp ke admin kami.</p>
            <div className="booking-benefits">
              <span><FileText size={15} />Kirim dokumen langsung di chat WhatsApp</span>
              <span><Paperclip size={15} />Format JPG, PNG, PDF, DOCX, XLSX</span>
              <span><Printer size={15} />Tidak Berwarna: Rp1.000 per lembar</span>
              <span><Palette size={15} />Berwarna: Rp2.000 per lembar</span>
            </div>
            <Link href="/katalog" className="back-link"><ArrowLeft size={15} /> Kembali ke katalog</Link>
          </aside>
          <form className="booking-form panel" onSubmit={submit}>
            <div className="panel-heading"><div><span className="step-label">PRINTING / 01</span><h2>Data printing</h2></div><span className="required-note"><i /> Wajib diisi</span></div>
            <div className="form-grid">
              <Label className="form-field full"><span>Nama lengkap <b>*</b></span><Input name="name" required maxLength={100} placeholder="Nama lengkap pelanggan" /></Label>
              <Label className="form-field"><span>Kelas <b>*</b></span><Input name="className" required maxLength={100} placeholder="Contoh: X PPLG 1" /></Label>
              <Label className="form-field"><span>Jurusan <b>*</b></span><Input name="major" required maxLength={100} placeholder="Contoh: Rekayasa Perangkat Lunak" /></Label>

              <Label className="form-field full"><span>Deskripsi tambahan <em>Opsional</em></span><Textarea name="printDescription" rows={3} maxLength={1500} placeholder="Contoh: bolak-balik, jilid klip, atau instruksi pengerjaan tambahan" /></Label>
              
              <div className="form-field full">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Pilihan cetak (Warna &amp; Lembar) <b>*</b>
                  </span>
                  <button
                    type="button"
                    onClick={addItem}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    + Tambah pilihan cetak
                  </button>
                </div>

                <div className="printing-file-list" aria-label="Daftar pilihan cetak">
                  {items.map((item, index) => (
                    <div className="printing-file-item" key={item.id}>
                      <div className="printing-file-item-info">
                        <span className="printing-file-order">{items.length > 1 ? `Pilihan ${index + 1}` : "Cetak"}</span>
                        <span className="printing-file-name">{item.colorMode}</span>
                      </div>
                      <div className="printing-file-item-controls">
                        <div
                          className="printing-color-toggle"
                          role="group"
                          aria-label={`Pilihan warna untuk item ${index + 1}`}
                        >
                          <button
                            type="button"
                            className={`printing-color-btn ${item.colorMode === "Berwarna" ? "active color-active" : ""}`}
                            onClick={() => updateColorMode(item.id, "Berwarna")}
                            aria-pressed={item.colorMode === "Berwarna"}
                          >
                            <Palette size={13} />
                            <span>Berwarna</span>
                            <small>(Rp2.000)</small>
                          </button>
                          <button
                            type="button"
                            className={`printing-color-btn ${item.colorMode === "Tidak Berwarna" ? "active bw-active" : ""}`}
                            onClick={() => updateColorMode(item.id, "Tidak Berwarna")}
                            aria-pressed={item.colorMode === "Tidak Berwarna"}
                          >
                            <Printer size={13} />
                            <span>Tidak Berwarna</span>
                            <small>(Rp1.000)</small>
                          </button>
                        </div>
                        <div className="printing-counter" aria-label={`Jumlah lembar untuk item ${index + 1}`}>
                          <button
                            type="button"
                            className="printing-counter-btn"
                            onClick={() => updateSheets(item.id, -1)}
                            disabled={item.sheets <= 1}
                            aria-label="Kurangi lembar"
                          >
                            -
                          </button>
                          <span className="printing-counter-value">{item.sheets} lembar</span>
                          <button
                            type="button"
                            className="printing-counter-btn"
                            onClick={() => updateSheets(item.id, 1)}
                            aria-label="Tambah lembar"
                          >
                            +
                          </button>
                        </div>
                        <strong className="printing-file-item-price">
                          {formatRupiah(item.sheets * (item.colorMode === "Tidak Berwarna" ? 1000 : 2000))}
                        </strong>
                        {items.length > 1 && (
                          <button
                            type="button"
                            className="printing-file-item-remove"
                            onClick={() => removeItem(item.id)}
                            aria-label="Hapus pilihan"
                          >
                            <X size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-field full pt-1">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                  {totalSheets} Lembar
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {totalColorSheets > 0 ? `${totalColorSheets} lbr Berwarna (@ Rp2.000)` : ""}
                  {totalColorSheets > 0 && totalBwSheets > 0 ? " · " : ""}
                  {totalBwSheets > 0 ? `${totalBwSheets} lbr Tidak Berwarna (@ Rp1.000)` : ""}
                </p>
              </div>
            </div>
            <div className="printing-total">
              <span>Catatan: <b>1 lembar Tidak Berwarna Rp1.000</b> · <b>1 lembar Berwarna Rp2.000</b></span>
              <strong>{formatRupiah(total)}</strong>
            </div>
            {error && <Alert variant="destructive" className="form-error"><AlertDescription>{error}</AlertDescription></Alert>}
            <div className="form-submit" style={{ justifyContent: "flex-end" }}>
              <Button type="submit" className="button button-blue w-full sm:w-auto text-base py-3 px-6 gap-2" disabled={uploading}>
                {uploading ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    <span>Menyiapkan WhatsApp...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle size={18} />
                    <span>Kirim File lewat WhatsApp</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
