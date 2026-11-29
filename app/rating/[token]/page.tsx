"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Send,
  Sparkles,
  Star,
} from "lucide-react";
import { Header, Footer } from "@/components/site";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchPublicRating, submitPublicRating, type PublicRatingResponse } from "@/lib/api";

const STAR_LABELS = [
  "",
  "Sangat Kecewa",
  "Kurang Puas",
  "Cukup Baik",
  "Puas",
  "Sangat Puas / Luar Biasa!",
];

export default function RatingPage() {
  return (
    <Suspense fallback={<RatingLoading />}>
      <RatingContent />
    </Suspense>
  );
}

function RatingLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <Header />
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-10 text-center shadow-lg max-w-md w-full">
          <LoaderCircle size={36} className="animate-spin text-amber-500 mx-auto mb-4" />
          <p className="text-sm text-[var(--muted)]">Memuat formulir penilaian...</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function RatingContent() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? "";
  const [data, setData] = useState<PublicRatingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [review, setReview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    fetchPublicRating(token)
      .then((res) => {
        setData(res);
        if (res.customerName) {
          setCustomerName(res.customerName);
        }
        if (res.status === "completed") {
          setSubmitted(true);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Gagal memuat link rating.");
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setSubmitError("Silakan pilih jumlah bintang rating (1 - 5).");
      return;
    }
    if (!customerName.trim()) {
      setSubmitError("Silakan isi nama Anda.");
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      await submitPublicRating(token, rating, review, customerName.trim());
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Gagal mengirim penilaian.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeStar = hoverRating || rating;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <Header />
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8">
        <div className="w-full max-w-lg mx-auto">
          {/* Loading State */}
          {loading && (
            <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-8 text-center shadow-lg space-y-4">
              <LoaderCircle className="animate-spin mx-auto text-amber-500" size={36} />
              <p className="text-sm text-[var(--muted)]">Memuat formulir penilaian...</p>
            </div>
          )}

          {/* Error / Not Found */}
          {!loading && error && (
            <div className="bg-[var(--card)] border border-rose-200 dark:border-rose-900/60 rounded-2xl p-8 text-center shadow-lg space-y-4">
              <div className="w-16 h-16 bg-rose-100 dark:bg-rose-950/60 rounded-full flex items-center justify-center mx-auto text-rose-600">
                <AlertCircle size={32} />
              </div>
              <h1 className="text-xl font-bold text-rose-700 dark:text-rose-400">Link Tidak Valid</h1>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{error}</p>
              <div className="pt-2">
                <ButtonLink href="/" variant="outline" className="button">
                  Kembali ke Beranda
                </ButtonLink>
              </div>
            </div>
          )}

          {/* Expired State */}
          {!loading && !error && data?.status === "expired" && !submitted && (
            <div className="bg-[var(--card)] border border-amber-200 dark:border-amber-900/60 rounded-2xl p-8 text-center shadow-lg space-y-4">
              <div className="w-16 h-16 bg-amber-100 dark:bg-amber-950/60 rounded-full flex items-center justify-center mx-auto text-amber-600">
                <Clock size={32} />
              </div>
              <h1 className="text-xl font-bold text-amber-700 dark:text-amber-400">Link Rating Telah Kadaluarsa</h1>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Link penilaian untuk pengerjaan <strong>{data.bookingCode}</strong> telah melewati batas waktu 1 jam. Demi mencegah spam dan penyalahgunaan, link ini otomatis dinonaktifkan.
              </p>
              <p className="text-xs text-[var(--muted)]">
                Jika Anda ingin menyampaikan ulasan atau pertanyaan, silakan hubungi admin kami melalui WhatsApp.
              </p>
              <div className="pt-2">
                <ButtonLink href="/" variant="outline" className="button">
                  Kembali ke Beranda
                </ButtonLink>
              </div>
            </div>
          )}

          {/* Already Completed State */}
          {!loading && !error && (submitted || data?.status === "completed") && (
            <div className="bg-[var(--card)] border border-emerald-200 dark:border-emerald-900/60 rounded-2xl p-8 text-center shadow-lg space-y-4 animate-in fade-in zoom-in-95 duration-300">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/60 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                <CheckCircle2 size={36} />
              </div>
              <h1 className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                Terima Kasih atas Penilaian Anda!
              </h1>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Penilaian Anda untuk pengerjaan pesanan <strong>{data?.bookingCode}</strong> telah tersimpan. Masukan Anda sangat berharga bagi kami untuk terus meningkatkan kualitas pelayanan.
              </p>
              <div className="p-3 bg-[var(--bg)] border border-[var(--line)] rounded-xl inline-block text-xs text-[var(--muted)]">
                🔒 Pengerjaan ini telah dinilai dan link ini sudah tidak dapat digunakan kembali.
              </div>
              <div className="pt-2">
                <ButtonLink href="/" className="button button-blue">
                  Kembali ke Beranda <ArrowRight size={15} className="ml-1" />
                </ButtonLink>
              </div>
            </div>
          )}

          {/* Active Rating Form */}
          {!loading && !error && data?.status === "active" && !submitted && (
            <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-6 sm:p-8 shadow-xl">
              <div className="text-center space-y-2 mb-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 mb-1">
                  <Sparkles size={14} />
                  <span>Penilaian Pengerjaan</span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight">Bagaimana Layanan Kami?</h1>
                <p className="text-sm text-[var(--muted)]">
                  Beri penilaian untuk hasil pengerjaan pesanan Anda.
                </p>
                <div className="inline-block mt-2 px-3 py-1 bg-[var(--bg)] border border-[var(--line)] rounded-lg text-xs font-mono text-[var(--muted)]">
                  Kode: <strong className="text-[var(--text)]">{data.bookingCode}</strong>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Star rating selector */}
                <div className="flex flex-col items-center justify-center gap-2 py-2">
                  <div className="flex items-center gap-2 sm:gap-3" role="radiogroup" aria-label="Pilih Bintang Penilaian">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 sm:p-1.5 transition-transform hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg cursor-pointer"
                        aria-label={`${star} Bintang`}
                      >
                        <Star
                          size={36}
                          className={`transition-colors ${
                            star <= activeStar
                              ? "text-amber-400 fill-amber-400 drop-shadow-[0_2px_8px_rgba(251,191,36,0.5)]"
                              : "text-zinc-300 dark:text-zinc-600 hover:text-amber-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="h-6 flex items-center justify-center">
                    <span className="text-sm font-semibold text-amber-600 dark:text-amber-400 transition-opacity">
                      {STAR_LABELS[activeStar] || "Pilih jumlah bintang"}
                    </span>
                  </div>
                </div>

                {/* Customer name field */}
                <div className="space-y-1.5">
                  <label htmlFor="name-input" className="block text-sm font-medium">
                    Nama Anda <span className="text-xs text-rose-500">*</span>
                  </label>
                  <Input
                    id="name-input"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Masukkan nama lengkap / panggilan Anda..."
                    maxLength={100}
                    required
                    className="w-full bg-[var(--bg)] border-[var(--line)] focus-visible:ring-amber-500 text-sm"
                  />
                  <p className="text-[11px] text-[var(--muted)]">
                    Nama ini akan ditampilkan bersama ulasan Anda.
                  </p>
                </div>

                {/* Review field */}
                <div className="space-y-2">
                  <label htmlFor="review-input" className="block text-sm font-medium">
                    Ulasan & Masukan <span className="text-xs text-[var(--muted)]">(Opsional)</span>
                  </label>
                  <Textarea
                    id="review-input"
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    placeholder="Tulis ulasan mengenai hasil pengerjaan, ketepatan waktu, atau kepuasan Anda..."
                    rows={4}
                    maxLength={1000}
                    className="w-full resize-none bg-[var(--bg)] border-[var(--line)] focus-visible:ring-amber-500 text-sm"
                  />
                  <div className="flex justify-between items-center text-xs text-[var(--muted)]">
                    <span>* Link ini hanya dapat digunakan satu kali</span>
                    <span>{review.length}/1000</span>
                  </div>
                </div>

                {submitError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={rating === 0 || submitting}
                  className="w-full button button-blue py-3 text-base flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" />
                      <span>Mengirim Penilaian...</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      <span>Kirim Penilaian</span>
                    </>
                  )}
                </Button>
              </form>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
