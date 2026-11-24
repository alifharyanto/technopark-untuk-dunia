"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Check } from "lucide-react";
import { Header, Footer } from "@/components/site";
import { CopyButton, DownloadQrButton } from "@/components/qr-actions";
import { StatusBadge } from "@/components/public-ui";
import { fetchPublicPrintingBooking } from "@/lib/api";
import { formatRupiah, type Booking } from "@/lib/data";
import { ButtonLink } from "@/components/ui/button-link";

export default function PrintingDetailPage() {
  return (
    <Suspense fallback={<><Header pathname="/print" /><main id="main-content" className="site-main site-container booking-detail-page"><p role="status">Memuat detail booking printing...</p></main><Footer /></>}>
      <PrintingDetailContent />
    </Suspense>
  );
}

function PrintingDetailContent() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);
  const origin = useSyncExternalStore(() => () => {}, () => window.location.origin, () => "");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchPublicPrintingBooking(code).then(setBooking).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Booking printing gagal dimuat."));
  }, [code]);

  return (
    <>
      <Header pathname="/print" />
      <main id="main-content" className="site-main site-container booking-detail-page">
        {!booking ? (
          <section className="site-error-state" role={error ? "alert" : "status"}>
            <span className="site-eyebrow">{error ? "Booking tidak ditemukan" : "Memuat booking"}</span>
            <h1>{error || "Memuat detail booking printing..."}</h1>
            {error && <ButtonLink href="/print/detail/booking">Booking printing baru</ButtonLink>}
          </section>
        ) : (
          <>
            <Link href="/" className="back-link"><ArrowLeft size={16} /> Kembali ke beranda</Link>
            <section className="booking-success"><span className="success-icon"><Check size={22} /></span><span className="site-eyebrow">Permintaan tercatat</span><h1>Terima kasih, {booking.name.split(" ")[0]}.</h1><p>Booking printing Anda sudah tersimpan. Tunjukkan QR ini kepada admin saat pengambilan.</p></section>
            <section className="booking-ticket" aria-label="Ringkasan booking printing">
              <div className="ticket-main">
                <div className="ticket-top"><span className="step-label">Kode booking printing</span><StatusBadge status={booking.status} /></div>
                <div className="booking-code"><code>{booking.code}</code><CopyButton value={booking.code} /></div>
                <div className="ticket-divider" />
                <div className="ticket-details">
                  <div><span>Pelanggan</span><strong>{booking.name}</strong></div>
                  <div><span>Kelas</span><strong>{booking.className}</strong></div>
                  <div><span>Jurusan</span><strong>{booking.major}</strong></div>
                  <div><span>WhatsApp</span><strong>{booking.whatsapp || "-"}</strong></div>
                  <div><span>Deskripsi tambahan</span><strong>{booking.printDescription || "Tidak ada"}</strong></div>
                  <div><span>Jumlah lembar</span><strong>{booking.printSheets} lembar</strong></div>
                  <div><span>Total printing</span><strong>{formatRupiah(booking.printTotalPrice ?? 0)}</strong></div>
                </div>
              </div>
              <div className="ticket-qr">
                <div className="qr-box">{origin && <QRCodeSVG id={`qr-svg-${booking.code}`} value={`${origin}/admin/page/booking/${encodeURIComponent(booking.code)}/detail`} size={224} level="H" includeMargin />}</div>
                <strong>QR khusus staf</strong>
                <span>Kode ini membuka detail booking printing setelah staf login admin.</span>
                <DownloadQrButton code={booking.code} />
              </div>
            </section>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
