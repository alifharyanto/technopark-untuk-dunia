"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, MapPin, Store } from "lucide-react";
import { fetchBooking } from "@/lib/api";
import type { Booking } from "@/lib/data";
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin-ui";
import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";

export function AdminBookingDetail({ bookingCode }: { bookingCode: string }) {
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchBooking(bookingCode)
      .then(setBooking)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Booking gagal dimuat."));
  }, [bookingCode]);

  useEffect(() => {
    const handleExpiredSession = () => {
      router.replace(`/admin/login?next=${encodeURIComponent(window.location.pathname)}`);
    };
    window.addEventListener("admin-auth-expired", handleExpiredSession);
    return () => window.removeEventListener("admin-auth-expired", handleExpiredSession);
  }, [router]);

  return (
    <main className="admin-detail-page">
      <Link href="/admin" className="back-link"><ArrowLeft size={15} /> Kembali ke dashboard</Link>
      {!booking ? (
        <section className="admin-panel admin-detail-panel">
          {error
            ? <EmptyState icon={<CalendarDays size={20} />} title="Booking tidak dapat dibuka" description={error} action={<ButtonLink href="/admin" className="button button-outline">Kembali ke dashboard</ButtonLink>} />
            : <div className="admin-detail-loading"><Skeleton /><Skeleton /><Skeleton /></div>}
        </section>
      ) : (
        <>
          <PageHeader breadcrumb="Booking" title={booking.name} description={<>Kode booking <code className="admin-mono-value">{booking.code}</code></>} actions={<StatusBadge status={booking.status} />} />
          <section className="admin-panel admin-detail-panel">
            <div className="admin-panel-head"><div><span className="admin-kicker">INFORMASI PELANGGAN</span><h2>Detail permintaan service</h2></div></div>
            <div className="staff-details-grid">
              {booking.serviceType === "printing" ? (
                <>
                  <div><span>KELAS</span><strong>{booking.className || "-"}</strong></div>
                  <div><span>JURUSAN</span><strong>{booking.major || "-"}</strong></div>
                  <div><span>NOMOR WHATSAPP</span><strong>{booking.whatsapp || "-"}</strong></div>
                  <div><span>DESKRIPSI TAMBAHAN</span><strong>{booking.printDescription || "Tidak ada"}</strong></div>
                  <div><span>JUMLAH PRINT</span><strong>{booking.printSheets ?? 0} lembar</strong></div>
                  <div><span>TOTAL HARGA</span><strong>{new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(booking.printTotalPrice ?? 0)}</strong></div>
                  <div className="staff-attachments">
                    <span>FILE PRINTING</span>
                    <div className="printing-admin-files">
                      {booking.media.map((source, index) => {
                        const isImage = /\.(jpg|jpeg|png)$/i.test(source);
                        return (
                          <div className="printing-admin-file" key={source}>
                            {isImage ? <a href={source} target="_blank" rel="noreferrer"><img src={source} alt={`Preview file printing ${index + 1}`} /></a> : <a href={source} target="_blank" rel="noreferrer" className="printing-file-placeholder">File {index + 1}</a>}
                            <a href={source} download>Unduh file {index + 1}</a>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <>
              <div><span>NOMOR TELEPON</span><strong>{booking.phone}</strong></div>
              <div><span>EMAIL</span><strong>{booking.email || "Tidak dicantumkan"}</strong></div>
              <div><span>METODE SERVICE</span><strong>{booking.mode === "visit" ? <><MapPin size={14} /> Teknisi ke lokasi</> : <><Store size={14} /> Antar ke workshop</>}</strong></div>
              <div><span>WAKTU DIBUAT</span><strong><CalendarDays size={14} />{new Date(booking.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</strong></div>
              <div className="staff-problem"><span>ALAMAT SERVICE</span><p>{booking.address}</p></div>
              <div className="staff-problem"><span>PERMASALAHAN</span><p>{booking.problem}</p></div>
              {booking.media.length > 0 && <div className="staff-attachments"><span>LAMPIRAN</span><div>{booking.media.map((source, index) => source.startsWith("data:video/") ? <video key={index} controls preload="metadata" src={source} /> : <a key={index} href={source} target="_blank" rel="noreferrer" className="attachment-preview" style={{ backgroundImage: `url("${source}")` }} aria-label={`Buka lampiran kendala ${index + 1}`} />)}</div></div>}
                </>
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
