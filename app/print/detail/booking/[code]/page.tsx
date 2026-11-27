"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Header, Footer } from "@/components/site";
import { DownloadQrButton } from "@/components/qr-actions";
import { StatusBadge } from "@/components/public-ui";
import { fetchPublicPrintingBooking } from "@/lib/api";
import { formatRupiah, type Booking } from "@/lib/data";
import { ButtonLink } from "@/components/ui/button-link";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/stepper";

const emptySubscribe = () => () => {};

let cachedSecond = 0;
const secondListeners = new Set<() => void>();

if (typeof window !== "undefined") {
  cachedSecond = Math.floor(Date.now() / 1000);
  setInterval(() => {
    const nextSecond = Math.floor(Date.now() / 1000);
    if (nextSecond !== cachedSecond) {
      cachedSecond = nextSecond;
      secondListeners.forEach((listener) => listener());
    }
  }, 1000);
}

function subscribeSeconds(listener: () => void) {
  secondListeners.add(listener);
  return () => {
    secondListeners.delete(listener);
  };
}

function getSecondSnapshot() {
  return cachedSecond;
}

function getServerSecondSnapshot() {
  return 0;
}

export default function PrintingDetailPage() {
  return (
    <Suspense fallback={<><Header pathname="/print" /><main id="main-content" className="site-main site-container booking-detail-page printing-receipt-page"><p role="status">Memuat detail booking printing...</p></main><Footer /></>}>
      <PrintingDetailContent />
    </Suspense>
  );
}

function PrintingDetailContent() {
  const router = useRouter();
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);
  const origin = useSyncExternalStore(emptySubscribe, () => window.location.origin, () => "");
  const currentSecond = useSyncExternalStore(subscribeSeconds, getSecondSnapshot, getServerSecondSnapshot);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [completionCountdown, setCompletionCountdown] = useState(30);
  const [cancellationCountdown, setCancellationCountdown] = useState(90); // 1.30 menit (90 detik)

  useEffect(() => {
    fetchPublicPrintingBooking(code).then((result) => {
      setBooking(result);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`printing_session_${code}`, JSON.stringify({
            code,
            createdAt: result.createdAt,
            storedAt: Date.now(),
          }));
        } catch {
          // localStorage may be unavailable in private mode
        }
      }
    }).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Booking printing gagal dimuat."));
  }, [code]);

  const createdTime = booking ? new Date(booking.createdAt).getTime() : 0;
  const nowMs = currentSecond ? currentSecond * 1000 : 0;
  const elapsedMs = nowMs && createdTime ? nowMs - createdTime : 0;
  const fifteenMinutes = 15 * 60 * 1000;
  const isWaiting = booking?.status === "Menunggu";
  const isTimedOut = isWaiting && elapsedMs >= fifteenMinutes;
  const isCompleted = booking?.status === "Selesai";
  const isCancelled = booking?.status === "Dibatalkan" || isTimedOut;
  const effectiveStatus = isTimedOut ? "Dibatalkan" : (booking?.status ?? "Menunggu");
  const remainingMs = Math.max(0, fifteenMinutes - elapsedMs);
  const remainingMins = Math.floor(remainingMs / 60000);
  const remainingSecs = Math.floor((remainingMs % 60000) / 1000);
  const countdownText = `${String(remainingMins).padStart(2, "0")}:${String(remainingSecs).padStart(2, "0")}`;

  const cancelMins = Math.floor(cancellationCountdown / 60);
  const cancelSecs = cancellationCountdown % 60;
  const cancelCountdownText = `${cancelMins}:${String(cancelSecs).padStart(2, "0")}`;

  // Sinkronisasi status antrean aktif di localStorage agar sesi pelanggan tetap tersimpan
  useEffect(() => {
    if (!booking || typeof window === "undefined") return;
    try {
      if (booking.status === "Selesai" || booking.status === "Dibatalkan" || isTimedOut) {
        localStorage.removeItem("active_printing_booking");
      } else {
        localStorage.setItem("active_printing_booking", JSON.stringify({
          code: booking.code,
          createdAtMs: new Date(booking.createdAt).getTime(),
          status: booking.status,
        }));
      }
    } catch {
      // Abaikan jika localStorage bermasalah
    }
  }, [booking, isTimedOut]);

  // Background polling agar status otomatis terupdate ketika admin mengubah status di dashboard
  const currentStatus = booking?.status;
  useEffect(() => {
    if (!currentStatus || currentStatus === "Selesai" || currentStatus === "Dibatalkan" || isTimedOut) return;
    let isMounted = true;
    const pollInterval = setInterval(async () => {
      try {
        const updated = await fetchPublicPrintingBooking(code);
        if (isMounted && updated) {
          setBooking((prev) => {
            if (
              prev?.status === updated.status &&
              prev?.cancellationReason === updated.cancellationReason &&
              prev?.printTotalPrice === updated.printTotalPrice
            ) {
              return prev;
            }
            return updated;
          });
        }
      } catch {
        // Silently ignore background polling failure
      }
    }, 4000);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
    };
  }, [code, currentStatus, isTimedOut]);

  // Hitung mundur 30 detik jika status pesanan selesai
  useEffect(() => {
    if (!isCompleted) return;
    const timer = setInterval(() => {
      setCompletionCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (typeof window !== "undefined") {
            try {
              window.close();
            } catch {
              // Abaikan jika browser membatasi penutupan tab
            }
          }
          router.push("/");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isCompleted, router]);

  // Hitung mundur 1 menit 30 detik (90 detik) jika status pesanan dibatalkan -> redirect ke booking cetak baru
  useEffect(() => {
    if (!isCancelled) return;
    const timer = setInterval(() => {
      setCancellationCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (typeof window !== "undefined") {
            try {
              window.close();
            } catch {
              // Abaikan jika browser membatasi penutupan tab
            }
          }
          router.push("/print/detail/booking?new=1");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isCancelled, router]);

  return (
    <>
      <Header pathname="/print" />
      <main id="main-content" className="site-main site-container booking-detail-page printing-receipt-page">
        {!booking ? (
          <section className="site-error-state" role={error ? "alert" : "status"}>
            <span className="site-eyebrow">{error ? "Booking tidak ditemukan" : "Memuat booking"}</span>
            <h1>{error || "Memuat detail booking printing..."}</h1>
            {error && <ButtonLink href="/print/detail/booking">Booking printing baru</ButtonLink>}
          </section>
        ) : isCompleted ? (
          /* TAMPILAN KETIKA STATUS SUDAH SELESAI */
          <div className="w-full flex flex-col items-center">
            <div className="w-full max-w-lg flex justify-start mb-4">
              <Link
                href="/"
                className="back-link inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors group"
              >
                <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
                Kembali ke beranda
              </Link>
            </div>

            <section
              className="printing-completion-card relative w-full max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-8 sm:p-12 shadow-xl shadow-emerald-500/5 flex flex-col items-center text-center overflow-hidden transition-all"
              aria-label="Pesanan Selesai"
            >
              {/* Top Accent Gradient Bar */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-400 via-teal-500 to-emerald-600" />

              {/* Glowing Icon Container */}
              <div className="printing-completion-icon relative my-3 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-emerald-400/25 blur-2xl animate-pulse" />
                <div className="relative w-24 h-24 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center ring-8 ring-emerald-50/80 dark:ring-emerald-900/30 shadow-sm">
                  <CheckCircle2 size={52} className="stroke-[2.25]" aria-hidden="true" />
                </div>
              </div>

              {/* Status Badge */}
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 my-2">
                <Sparkles size={13} className="text-emerald-600 dark:text-emerald-400" />
                Pesanan Selesai
              </div>

              {/* Main Heading */}
              <h1 className="printing-completion-title text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-2 mb-2 font-heading">
                Terima kasih telah menggunakan jasa kami
              </h1>
              <p className="printing-completion-subtitle text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed mb-6">
                Dokumen Anda telah selesai dicetak dan pesanan telah diselesaikan oleh staf workshop kami.
              </p>

              {/* Countdown Text (tanpa pill biru dan tanpa tombol jeda) */}
              <p
                className="printing-completion-countdown-text flex items-center justify-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-8"
                role="status"
                aria-live="polite"
              >
                <Clock size={15} className="text-slate-400 dark:text-slate-500 animate-pulse shrink-0" aria-hidden="true" />
                <span>
                  Halaman ini akan ditutup dalam waktu{" "}
                  <strong className="font-semibold text-slate-700 dark:text-slate-200 font-mono text-sm px-0.5">
                    {completionCountdown}
                  </strong>{" "}
                  detik.
                </span>
              </p>

              {/* Action Buttons */}
              <div className="printing-completion-actions w-full max-w-md flex flex-col sm:flex-row gap-3">
                <ButtonLink
                  href="/"
                  className="flex-1 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-semibold py-3 px-5 rounded-xl shadow-md shadow-amber-500/20 transition-all text-center justify-center min-h-[48px]"
                >
                  Kembali ke Beranda Sekarang
                </ButtonLink>
                <ButtonLink
                  href="/print/detail/booking?new=1"
                  variant="outline"
                  className="flex-1 rounded-xl text-center justify-center min-h-[48px] font-medium"
                >
                  Booking Cetak Baru
                </ButtonLink>
              </div>
            </section>
          </div>
        ) : isCancelled ? (
          /* TAMPILAN KETIKA STATUS PESANAN DIBATALKAN / DITOLAK */
          <div className="w-full flex flex-col items-center">
            <div className="w-full max-w-lg flex justify-start mb-4">
              <Link
                href="/"
                className="back-link inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors group"
              >
                <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
                Kembali ke beranda
              </Link>
            </div>

            <section
              className="printing-rejection-card relative w-full max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-8 sm:p-12 shadow-xl shadow-rose-500/5 flex flex-col items-center text-center overflow-hidden transition-all"
              aria-label="Pesanan Dibatalkan"
            >
              {/* Top Accent Gradient Bar in Red */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-rose-500 via-red-500 to-rose-600" />

              {/* Glowing Cross Icon Container */}
              <div className="printing-rejection-icon relative my-3 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-rose-500/20 blur-2xl animate-pulse" />
                <div className="relative w-24 h-24 rounded-full bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center ring-8 ring-rose-50/80 dark:ring-rose-900/30 shadow-sm">
                  <XCircle size={52} className="stroke-[2.25]" aria-hidden="true" />
                </div>
              </div>

              {/* Status Badge */}
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60 my-2">
                <AlertCircle size={13} className="text-rose-600 dark:text-rose-400" />
                Pesanan Dibatalkan
              </div>

              {/* Main Heading */}
              <h1 className="printing-rejection-title text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-2 mb-3 font-heading">
                Maaf, pesanan Anda dibatalkan
              </h1>

              {/* Reason Box */}
              <div className="w-full max-w-sm rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 p-4 text-left my-3">
                <p className="text-xs font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider mb-1">
                  Keterangan Pembatalan
                </p>
                <p className="text-sm font-medium text-rose-950 dark:text-rose-100 leading-relaxed">
                  Alasan : {booking.cancellationReason || (isTimedOut ? "Waktu sesi habis (15 menit tanpa respon staf workshop)" : "Pesanan dibatalkan oleh pihak workshop")}
                </p>
              </div>

              {/* Countdown Timer Text (1.30 menit / 90 detik ke booking baru) */}
              <p
                className="printing-rejection-countdown-text flex items-center justify-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 my-2"
                role="status"
                aria-live="polite"
              >
                <Clock size={15} className="text-rose-500 animate-pulse shrink-0" aria-hidden="true" />
                <span>
                  Halaman dialihkan ke booking baru dalam{" "}
                  <strong className="font-semibold text-rose-700 dark:text-rose-300 font-mono text-sm px-1.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800">
                    {cancelCountdownText}
                  </strong>
                </span>
              </p>

              {/* Order Meta Snapshot - hanya nomor pesanan tanpa jumlah lembar */}
              <div className="w-full max-w-sm text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-4 mt-2 mb-6 text-center">
                <span>Nomor Pesanan: <strong className="font-mono text-slate-800 dark:text-slate-200 text-sm font-semibold">{booking.code}</strong></span>
              </div>

              {/* Action Buttons */}
              <div className="printing-rejection-actions w-full max-w-md flex flex-col sm:flex-row gap-3">
                <ButtonLink
                  href="/"
                  className="btn-home-action flex-1 !bg-slate-900 hover:!bg-slate-800 active:!bg-black font-semibold py-3 px-5 rounded-xl shadow-md transition-all text-center justify-center min-h-[48px]"
                  style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
                >
                  <span className="font-semibold text-white" style={{ color: "#ffffff" }}>
                    Kembali ke Beranda
                  </span>
                </ButtonLink>
                <ButtonLink
                  href="/print/detail/booking?new=1"
                  variant="outline"
                  className="flex-1 rounded-xl text-center justify-center min-h-[48px] font-medium"
                >
                  Booking Cetak Baru
                </ButtonLink>
              </div>
            </section>
          </div>
        ) : (
          <>
            <Link href="/" className="back-link"><ArrowLeft size={16} /> Kembali ke beranda</Link>

            {/* QR UTAMA DI ATAS */}
            <section className="printing-qr-hero" aria-label="QR Code Pengambilan Printing">
              <div className="printing-qr-card">
                <span className="step-label">KODE VERIFIKASI CETAK</span>
                <div className="printing-qr-box">
                  {origin && (
                    <QRCodeSVG
                      id={`qr-svg-${booking.code}`}
                      value={`${origin}/admin/page/booking/${encodeURIComponent(booking.code)}/detail`}
                      size={260}
                      level="H"
                      includeMargin
                    />
                  )}
                </div>
                <div className="printing-qr-meta">
                  <div className="printing-single-code">
                    <code>{booking.code}</code>
                  </div>
                  <p className="printing-qr-hint">Tunjukkan atau scan QR ini kepada staf di workshop untuk verifikasi dan pengambilan dokumen cetak.</p>
                  <div className="printing-qr-actions">
                    <DownloadQrButton code={booking.code} />
                  </div>
                </div>
              </div>
            </section>

            {/* CARD INFORMASI DI BAWAH QR */}
            <section className="printing-info-card" aria-label="Informasi Booking Printing">
              <div className="printing-info-top">
                <div>
                  <span className="step-label">STATUS PERMINTAAN</span>
                  <h2>Detail Pesanan Printing</h2>
                </div>
                <StatusBadge status={effectiveStatus} />
              </div>

              {isTimedOut ? (
                <div className="printing-timeout-alert" role="alert">
                  <AlertCircle size={20} />
                  <div>
                    <strong>Sesi telah berakhir (15 menit)</strong>
                    <p>Pesanan otomatis dibatalkan karena tidak ada konfirmasi atau respon dari admin dalam 15 menit.</p>
                  </div>
                </div>
              ) : isWaiting ? (
                <div className="printing-session-timer" role="timer" aria-live="polite">
                  <Clock size={16} />
                  <div className="printing-session-timer-copy">
                    <span>Sesi aktif menunggu respon admin: <strong>{countdownText}</strong></span>
                    <small>Pesanan otomatis dibatalkan jika tidak ada respon dalam 15 menit.</small>
                  </div>
                </div>
              ) : null}

              {!isTimedOut && (
                <section className="booking-progress" aria-label="Tahapan status printing">
                  <div className="booking-progress-heading">
                    <h2>Tahapan Pengerjaan</h2>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={refreshing}
                      onClick={async () => {
                        setRefreshing(true);
                        setError("");
                        try {
                          setBooking(await fetchPublicPrintingBooking(code));
                        } catch (reason) {
                          setError(reason instanceof Error ? reason.message : "Status printing gagal diperbarui.");
                        } finally {
                          setRefreshing(false);
                        }
                      }}
                    >
                      <RefreshCw size={14} />
                      {refreshing ? "Memuat..." : "Perbarui status"}
                    </Button>
                  </div>
                  {error && <p className="booking-refresh-error" role="alert">{error}</p>}
                  <Stepper
                    label="Tahapan status printing"
                    currentStep={
                      booking.status === "Selesai" ? 4
                      : booking.status === "Siap diambil" ? 3
                      : booking.status === "Dikonfirmasi" ? 2
                      : 1
                    }
                    steps={[
                      { label: "Permintaan diterima" },
                      { label: "Dikonfirmasi" },
                      { label: "Siap diambil" },
                      { label: "Selesai" },
                    ]}
                  />
                </section>
              )}

              <div className="ticket-divider" />

              <div className="ticket-details printing-details-grid">
                <div><span>Pelanggan</span><strong>{booking.name}</strong></div>
                <div><span>Kelas</span><strong>{booking.className || "-"}</strong></div>
                <div><span>Jurusan</span><strong>{booking.major || "-"}</strong></div>
                <div><span>WhatsApp</span><strong>{booking.whatsapp || "-"}</strong></div>
                <div><span>Jenis warna</span><strong>{booking.colorMode || "Berwarna"}</strong></div>
                <div><span>Jumlah lembar</span><strong>{booking.printSheets} lembar</strong></div>
                <div><span>Total biaya</span><strong className="printing-total-price">{formatRupiah(booking.printTotalPrice ?? 0)}</strong></div>
                <div><span>Waktu pengajuan</span><strong><CalendarDays size={14} />{new Date(booking.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</strong></div>
                <div><span>Deskripsi tambahan</span><strong>{booking.printDescription || "Tidak ada catatan khusus"}</strong></div>
              </div>
            </section>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
