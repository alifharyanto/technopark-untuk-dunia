"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, CalendarDays, Check, MapPin, RefreshCw, Store } from "lucide-react";
import { Footer, Header } from "@/components/site";
import { CopyButton, DownloadQrButton } from "@/components/qr-actions";
import { StatusBadge } from "@/components/public-ui";
import { fetchPublicBooking, type BookingReceipt } from "@/lib/api";
import { ButtonLink } from "@/components/ui/button-link";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/stepper";

export default function BookingDetailPage() {
  return (
    <Suspense fallback={<BookingLoading />}>
      <BookingDetailContent />
    </Suspense>
  );
}

function BookingLoading() {
  return (
    <>
      <Header pathname="/booking" />
      <main id="main-content" className="site-main site-container booking-detail-page">
        <p role="status">Memuat detail booking...</p>
      </main>
      <Footer />
    </>
  );
}

function BookingDetailContent() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);
  const origin = useSyncExternalStore(() => () => {}, () => window.location.origin, () => "");
  const [booking, setBooking] = useState<BookingReceipt | null>(null);
  const [loadError, setLoadError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchPublicBooking(code)
      .then(setBooking)
      .catch((reason: unknown) => setLoadError(reason instanceof Error ? reason.message : "Booking gagal dimuat."));
  }, [code]);

  return (
    <>
      <Header pathname="/booking" />
      <main id="main-content" className="site-main site-container booking-detail-page">
        {!booking ? (
          <section className="site-error-state" role={loadError ? "alert" : "status"}>
            <span className="site-eyebrow">{loadError ? "Booking tidak ditemukan" : "Memuat booking"}</span>
            <h1>{loadError || "Memuat detail booking..."}</h1>
            {loadError && <p>Periksa kode booking atau hubungi tim Untuk Dunia.</p>}
            <ButtonLink href="/booking">Buat booking baru</ButtonLink>
          </section>
        ) : (
          <>
            <Link href="/" className="back-link"><ArrowLeft size={16} /> Kembali ke beranda</Link>
            <section className="booking-success">
              <span className="success-icon"><Check size={22} /></span>
              <span className="site-eyebrow">Permintaan tercatat</span>
              <h1>Terima kasih, {booking.name.split(" ")[0]}.</h1>
              <p>Permintaan service Anda sudah tersimpan. Simpan kode ini untuk melihat status dan verifikasi saat bertemu tim kami.</p>
            </section>
            <section className="booking-ticket" aria-label="Ringkasan booking">
              <div className="ticket-main">
                <div className="ticket-top">
                  <span className="step-label">Kode booking</span>
                  <StatusBadge status={booking.status} />
                </div>
                <div className="booking-code">
                  <code>{booking.code}</code>
                  <CopyButton value={booking.code} />
                </div>
                <div className="ticket-divider" />
                <div className="ticket-details">
                  <div><span>Pelanggan</span><strong>{booking.name}</strong></div>
                  <div><span>Jenis service</span><strong>{booking.mode === "visit" ? "Teknisi ke lokasi" : "Antar ke workshop"}</strong></div>
                  <div><span>Waktu dibuat</span><strong><CalendarDays size={15} />{new Date(booking.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</strong></div>
                </div>
                <div className="ticket-privacy"><Check size={15} />Simpan kode ini. Detail lengkap booking hanya dapat dilihat staf setelah login admin.</div>
                <section className="booking-progress" aria-label="Tahapan status booking">
                  <div className="booking-progress-heading"><h2>Status permintaan</h2><Button type="button" variant="outline" size="sm" disabled={refreshing} onClick={async () => { setRefreshing(true); setLoadError(""); try { setBooking(await fetchPublicBooking(code)); } catch (reason) { setLoadError(reason instanceof Error ? reason.message : "Status booking gagal diperbarui."); } finally { setRefreshing(false); } }}><RefreshCw size={14} />{refreshing ? "Memuat..." : "Perbarui status"}</Button></div>
                  {loadError && <p className="booking-refresh-error" role="alert">{loadError}</p>}
                  <Stepper label="Tahapan status booking" currentStep={booking.status === "Selesai" ? 3 : booking.status === "Dikonfirmasi" ? 2 : 1} steps={[{ label: "Permintaan diterima" }, { label: "Jadwal dikonfirmasi" }, { label: "Layanan selesai" }]} />
                </section>
              </div>
              <div className="ticket-qr">
                <div className="qr-box">
                  {origin && <QRCodeSVG id={`qr-svg-${booking.code}`} value={`${origin}/admin/page/booking/${encodeURIComponent(booking.code)}/detail`} size={224} level="H" includeMargin />}
                </div>
                <strong>QR khusus staf</strong>
                <span>Staf login ke dashboard, buka Scan QR, lalu arahkan kamera ke kode ini.</span>
                <DownloadQrButton code={booking.code} />
              </div>
            </section>
            <div className="next-step">
              <span className="next-step-icon">{booking.mode === "visit" ? <MapPin size={18} /> : <Store size={18} />}</span>
              <p><strong>Langkah selanjutnya</strong><br />Tim Untuk Dunia akan menghubungi Anda untuk mengonfirmasi jadwal service.</p>
            </div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
