"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, CalendarDays, Check, Copy, MapPin, Printer, Store } from "lucide-react";
import { Footer, Header, SectionEyebrow } from "@/components/site";
import { fetchPublicBooking, type BookingReceipt } from "@/lib/api";

export default function BookingDetailPage() {
  return (
    <Suspense fallback={<BookingLoading />}>
      <BookingDetailContent />
    </Suspense>
  );
}

function BookingLoading() {
  return <main className="inner-page booking-detail-page"><div className="empty-state">Memuat detail booking...</div></main>;
}

function BookingDetailContent() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);
  const origin = useSyncExternalStore(() => () => {}, () => window.location.origin, () => "");
  const [copied, setCopied] = useState(false);
  const [booking, setBooking] = useState<BookingReceipt | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    fetchPublicBooking(code).then(setBooking).catch((reason: unknown) => setLoadError(reason instanceof Error ? reason.message : "Booking gagal dimuat."));
  }, [code]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <Header />
      <main className="inner-page booking-detail-page">
        {!booking ? (
          <div className="not-found panel">
            <SectionEyebrow>{loadError ? "BOOKING TIDAK DITEMUKAN" : "MEMUAT BOOKING"}</SectionEyebrow>
            <h1>{loadError || "Memuat detail booking..."}</h1>
            {loadError && <p>Periksa kode booking atau hubungi tim Untuk Dunia.</p>}
            <Link href="/booking" className="button button-blue">Buat booking baru</Link>
          </div>
        ) : (
          <>
            <Link href="/" className="back-link"><ArrowLeft size={15} /> Kembali ke beranda</Link>
            <div className="booking-success">
              <div className="success-icon"><Check size={22} /></div>
              <SectionEyebrow>PERMINTAAN TERCATAT</SectionEyebrow>
              <h1>Terima kasih, {booking.name.split(" ")[0]}.</h1>
              <p>Permintaan service Anda sudah tersimpan. Simpan kode ini untuk melihat status dan verifikasi saat bertemu tim kami.</p>
            </div>
            <div className="booking-ticket panel">
              <div className="ticket-main">
                <div className="ticket-top"><span className="step-label">KODE BOOKING</span><span className="status-badge status-waiting">{booking.status}</span></div>
                <button className="booking-code" type="button" onClick={copyCode}>{code}<span>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Tersalin" : "Salin"}</span></button>
                <div className="ticket-divider" />
                <div className="ticket-details">
                  <div><span>PELANGGAN</span><strong>{booking.name}</strong></div>
                  <div><span>JENIS SERVICE</span><strong>{booking.mode === "visit" ? "Teknisi ke lokasi" : "Antar ke workshop"}</strong></div>
                  <div><span>WAKTU DIBUAT</span><strong><CalendarDays size={14} />{new Date(booking.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</strong></div>
                  <div><span>KODE BOOKING</span><strong>{booking.code}</strong></div>
                </div>
                <div className="ticket-privacy"><Check size={14} />Simpan kode ini. Detail lengkap booking hanya dapat dilihat staf setelah login admin.</div>
              </div>
              <div className="ticket-qr">
                <div className="qr-box">{origin && <QRCodeSVG value={`${origin}/admin/page/booking/${encodeURIComponent(code)}/detail`} size={150} level="M" includeMargin />}</div>
                <strong>QR khusus staf</strong>
                <span>Staf login ke dashboard, buka Scan QR, lalu arahkan kamera ke kode ini.</span>
                <button className="button button-outline print-button" onClick={() => window.print()}><Printer size={15} /> Cetak kode</button>
              </div>
            </div>
            <div className="next-step"><span className="next-step-icon">{booking.mode === "visit" ? <MapPin size={18} /> : <Store size={18} />}</span><p><strong>Langkah selanjutnya</strong><br />Tim Untuk Dunia akan menghubungi Anda untuk mengonfirmasi jadwal service.</p></div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
