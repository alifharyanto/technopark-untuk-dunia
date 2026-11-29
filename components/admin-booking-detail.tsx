"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, MapPin, Star, Store } from "lucide-react";
import { fetchBooking } from "@/lib/api";
import { getBookingFileColorMode, type Booking } from "@/lib/data";
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminRatingDialog } from "@/components/admin-rating-dialog";

export function AdminBookingDetail({ bookingCode }: { bookingCode: string }) {
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [ratingOpen, setRatingOpen] = useState(false);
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
          <PageHeader
            breadcrumb={booking.serviceType === "printing" ? "Printing" : "Booking"}
            title={booking.name}
            description={<>Kode {booking.serviceType === "printing" ? "printing" : "booking"} <code className="admin-mono-value">{booking.code}</code></>}
            actions={
              <div className="admin-header-actions-group">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="booking-rating-button"
                  onClick={() => setRatingOpen(true)}
                  title="Salin atau kelola link rating untuk pelanggan"
                >
                  <Star size={14} className="text-amber-500 fill-amber-500" />
                  <span>Link Rating</span>
                </Button>
                <StatusBadge status={booking.status} />
              </div>
            }
          />
          <section className="admin-panel admin-detail-panel">
            {booking.status === "Dibatalkan" && (
              <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                <p className="font-bold text-sm sm:text-base mb-1">Pesanan Dibatalkan</p>
                <p className="text-sm">
                  <span className="font-semibold">Alasan pembatalan:</span>{" "}
                  {booking.cancellationReason || "Tidak ada alasan spesifik"}
                </p>
              </div>
            )}
            <div className="admin-panel-head"><div><span className="admin-kicker">INFORMASI PELANGGAN</span><h2>{booking.serviceType === "printing" ? "Detail pesanan printing" : "Detail permintaan service"}</h2></div></div>
            <div className="staff-details-grid">
              {booking.serviceType === "printing" ? (
                <>
                  <div><span>KELAS</span><strong>{booking.className || "-"}</strong></div>
                  <div><span>JURUSAN</span><strong>{booking.major || "-"}</strong></div>
                  <div><span>NOMOR WHATSAPP</span><strong>{booking.whatsapp || "-"}</strong></div>
                  <div><span>JENIS WARNA</span><strong>{booking.colorMode || "Berwarna"}</strong></div>
                  <div><span>DESKRIPSI TAMBAHAN</span><strong>{booking.printDescription || "Tidak ada"}</strong></div>
                  <div><span>JUMLAH PRINT</span><strong>{booking.printSheets ?? 0} lembar</strong></div>
                  <div><span>TOTAL HARGA</span><strong>{new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(booking.printTotalPrice ?? 0)}</strong></div>
                  {booking.media.length > 0 && (
                    <div className="staff-attachments">
                      <span>FILE PRINTING</span>
                      <div className="printing-admin-files">
                        {booking.media.map((source, index) => {
                          const isImage = /\.(jpg|jpeg|png|webp)$/i.test(source);
                          const fileColorMode = getBookingFileColorMode(booking, index);
                          return (
                            <div className="printing-admin-file" key={source}>
                              <h6 className="printing-admin-file-heading">
                                <span>File {index + 1}</span>
                                <span>·</span>
                                <span className={fileColorMode === "Tidak Berwarna" ? "text-slate-500 font-medium" : "text-blue-600 font-medium"}>
                                  {fileColorMode}
                                </span>
                              </h6>
                              {isImage ? (
                                <Image src={source} alt={`Preview file printing ${index + 1}`} width={240} height={180} sizes="240px" />
                              ) : (
                                <div className="printing-file-placeholder">File {index + 1}</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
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

          <AdminRatingDialog
            open={ratingOpen}
            onOpenChange={setRatingOpen}
            bookingCode={booking.code}
            customerName={booking.name}
            customerPhone={booking.phone}
          />
        </>
      )}
    </main>
  );
}
