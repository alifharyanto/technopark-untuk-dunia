"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, MapPin, Store } from "lucide-react";
import { fetchBooking } from "@/lib/api";
import type { Booking } from "@/lib/data";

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
          <span className="admin-kicker">{error ? "BOOKING TIDAK DAPAT DIBUKA" : "MEMUAT BOOKING"}</span>
          <h1>{error || "Memuat detail booking..."}</h1>
        </section>
      ) : (
        <>
          <header className="admin-page-heading"><div><span className="admin-kicker">DETAIL BOOKING · ADMIN</span><h1>{booking.name}</h1><p>Kode booking <strong>{booking.code}</strong></p></div><span className={`status-badge ${booking.status === "Selesai" ? "status-done" : booking.status === "Dikonfirmasi" ? "status-confirmed" : "status-waiting"}`}>{booking.status}</span></header>
          <section className="admin-panel admin-detail-panel">
            <div className="admin-panel-head"><div><span className="admin-kicker">INFORMASI PELANGGAN</span><h2>Detail permintaan service</h2></div></div>
            <div className="staff-details-grid">
              <div><span>NOMOR TELEPON</span><strong>{booking.phone}</strong></div>
              <div><span>EMAIL</span><strong>{booking.email || "Tidak dicantumkan"}</strong></div>
              <div><span>METODE SERVICE</span><strong>{booking.mode === "visit" ? <><MapPin size={14} /> Teknisi ke lokasi</> : <><Store size={14} /> Antar ke workshop</>}</strong></div>
              <div><span>WAKTU DIBUAT</span><strong><CalendarDays size={14} />{new Date(booking.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</strong></div>
              <div className="staff-problem"><span>ALAMAT SERVICE</span><p>{booking.address}</p></div>
              <div className="staff-problem"><span>PERMASALAHAN</span><p>{booking.problem}</p></div>
              {booking.media.length > 0 && <div className="staff-attachments"><span>LAMPIRAN</span><div>{booking.media.map((source, index) => source.startsWith("data:video/") ? <video key={index} controls preload="metadata" src={source} /> : <a key={index} href={source} target="_blank" rel="noreferrer" className="attachment-preview" style={{ backgroundImage: `url("${source}")` }} aria-label={`Buka lampiran kendala ${index + 1}`} />)}</div></div>}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
