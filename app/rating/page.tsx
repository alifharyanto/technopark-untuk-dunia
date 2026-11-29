"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Filter,
  LoaderCircle,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { Header, Footer } from "@/components/site";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import {
  fetchPublicRatingsList,
  type PublicRatingListItem,
  type PublicRatingStats,
} from "@/lib/api";

const STAR_LABELS: Record<number, string> = {
  5: "Sangat Puas",
  4: "Puas",
  3: "Cukup Baik",
  2: "Kurang Puas",
  1: "Sangat Kecewa",
};

export default function PublicRatingShowcasePage() {
  const [selectedStar, setSelectedStar] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<PublicRatingListItem[]>([]);
  const [stats, setStats] = useState<PublicRatingStats>({
    total: 0,
    average: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [error, setError] = useState("");

  const loadData = async (star?: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchPublicRatingsList({ star, limit: 50 });
      setItems(res.items);
      setStats(res.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat ulasan pelanggan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedStar);
  }, [selectedStar]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <Header pathname="/rating" />
      <main id="main-content" className="flex-1 py-10 sm:py-14 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Header Banner */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <Sparkles size={14} />
              <span>Transparansi & Kepuasan Pelanggan</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Ulasan & Penilaian Pelanggan
            </h1>
            <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed">
              Semua ulasan di bawah ini berasal dari pelanggan terverifikasi yang telah menyelesaikan pengerjaan layanan perangkat atau pemesanan di Teaching Factory (TEFA) Untuk Dunia.
            </p>
          </div>

          {/* Stats & Rating Breakdown Card */}
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              {/* Left: Overall Score */}
              <div className="md:col-span-4 text-center md:text-left flex flex-col items-center md:items-start justify-center border-b md:border-b-0 md:border-r border-[var(--line)] pb-6 md:pb-0 md:pr-6">
                <div className="text-5xl sm:text-6xl font-black text-amber-500 tracking-tight flex items-baseline gap-1">
                  {stats.average > 0 ? stats.average.toFixed(1) : "5.0"}
                  <span className="text-xl font-medium text-[var(--muted)]">/ 5</span>
                </div>
                <div className="flex items-center gap-1 my-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={20}
                      className={
                        star <= Math.round(stats.average || 5)
                          ? "text-amber-400 fill-amber-400 drop-shadow-[0_1px_4px_rgba(251,191,36,0.4)]"
                          : "text-zinc-300 dark:text-zinc-700"
                      }
                    />
                  ))}
                </div>
                <p className="text-xs text-[var(--muted)]">
                  Berdasarkan <strong>{stats.total} ulasan terverifikasi</strong>
                </p>
                <div className="mt-4 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  <ShieldCheck size={16} />
                  <span>100% Ulasan dari Pelanggan Riil</span>
                </div>
              </div>

              {/* Right: Distribution Bars */}
              <div className="md:col-span-8 space-y-2.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = stats.distribution[star as keyof typeof stats.distribution] || 0;
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  const isSelected = selectedStar === star;

                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSelectedStar(isSelected ? undefined : star)}
                      className={`w-full flex items-center gap-3 text-xs p-1.5 rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-left ${
                        isSelected ? "bg-amber-500/10 font-bold ring-1 ring-amber-500/30" : ""
                      }`}
                    >
                      <div className="w-16 flex items-center gap-1 font-medium shrink-0">
                        <span>{star} Bintang</span>
                      </div>
                      <div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all duration-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="w-20 text-right text-[var(--muted)] shrink-0 tabular-nums">
                        <span>{count} ulasan ({pct}%)</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Star Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-b border-[var(--line)] pb-4">
            <span className="text-xs font-semibold text-[var(--muted)] flex items-center gap-1.5 mr-1">
              <Filter size={14} /> Filter Bintang:
            </span>
            <Button
              size="sm"
              variant={selectedStar === undefined ? "default" : "outline"}
              className={`text-xs rounded-full h-8 px-3.5 ${
                selectedStar === undefined ? "bg-amber-500 hover:bg-amber-600 text-white" : ""
              }`}
              onClick={() => setSelectedStar(undefined)}
            >
              Semua ({stats.total})
            </Button>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.distribution[star as keyof typeof stats.distribution] || 0;
              const isSelected = selectedStar === star;
              return (
                <Button
                  key={star}
                  size="sm"
                  variant={isSelected ? "default" : "outline"}
                  className={`text-xs rounded-full h-8 px-3.5 gap-1 ${
                    isSelected ? "bg-amber-500 hover:bg-amber-600 text-white" : ""
                  }`}
                  onClick={() => setSelectedStar(isSelected ? undefined : star)}
                >
                  <Star size={13} className={isSelected ? "fill-white" : "fill-amber-400 text-amber-400"} />
                  <span>{star} ({count})</span>
                </Button>
              );
            })}
          </div>

          {/* Review List */}
          <div className="space-y-4">
            {loading && (
              <div className="py-16 text-center space-y-3">
                <LoaderCircle size={32} className="animate-spin mx-auto text-amber-500" />
                <p className="text-sm text-[var(--muted)]">Memuat ulasan pelanggan...</p>
              </div>
            )}

            {!loading && error && (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-2">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            {!loading && !error && items.length === 0 && (
              <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
                  <Star size={24} />
                </div>
                <h3 className="text-base font-bold">Belum Ada Ulasan untuk Kategori Ini</h3>
                <p className="text-xs text-[var(--muted)] max-w-sm mx-auto">
                  {selectedStar !== undefined
                    ? `Belum ada ulasan dengan rating ${selectedStar} bintang.`
                    : "Belum ada ulasan publik yang masuk. Ulasan akan muncul setelah pelanggan memberikan penilaian."}
                </p>
                {selectedStar !== undefined && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs"
                    onClick={() => setSelectedStar(undefined)}
                  >
                    Tampilkan Semua Bintang
                  </Button>
                )}
              </div>
            )}

            {!loading && !error && items.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((review) => {
                  const dateFormatted = review.ratedAt
                    ? new Date(review.ratedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                    : "";

                  return (
                    <article
                      key={review.id}
                      className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:border-amber-400/50 transition-colors space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-semibold text-sm text-[var(--text)]">
                              {review.customerName || "Pelanggan Terverifikasi"}
                            </h4>
                            <p className="text-[11px] text-[var(--muted)]">
                              {review.serviceType
                                ? `Layanan: ${review.serviceType}`
                                : `Pengerjaan #${review.bookingCode}`}
                            </p>
                          </div>
                          <span className="text-[11px] text-[var(--muted)] shrink-0">
                            {dateFormatted}
                          </span>
                        </div>

                        {/* Stars */}
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                size={15}
                                className={
                                  s <= review.rating
                                    ? "text-amber-400 fill-amber-400"
                                    : "text-zinc-300 dark:text-zinc-700"
                                }
                              />
                            ))}
                          </div>
                          <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 ml-1">
                            {STAR_LABELS[review.rating] || `${review.rating} / 5`}
                          </span>
                        </div>

                        {/* Comment */}
                        {review.review ? (
                          <blockquote className="text-xs text-[var(--text)] leading-relaxed italic bg-[var(--bg)] p-3 rounded-xl border border-[var(--line)]">
                            &ldquo;{review.review}&rdquo;
                          </blockquote>
                        ) : (
                          <p className="text-xs text-[var(--muted)] italic">
                            (Pelanggan memberikan rating bintang {review.rating} tanpa teks ulasan)
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[var(--muted)] pt-2 border-t border-[var(--line)]">
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                          <CheckCircle2 size={13} /> Terverifikasi
                        </span>
                        <span className="font-mono text-[10px]">#{review.bookingCode}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Info / CTA */}
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-6 sm:p-8 text-center space-y-4">
            <h3 className="text-base sm:text-lg font-bold">
              Ingin Memberikan Penilaian untuk Pengerjaan Anda?
            </h3>
            <p className="text-xs sm:text-sm text-[var(--muted)] max-w-xl mx-auto leading-relaxed">
              Tautan penilaian resmi diberikan secara otomatis oleh petugas TEFA melalui WhatsApp setelah pengerjaan perangkat Anda selesai di workshop kami.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <ButtonLink href="/booking" variant="outline" className="text-xs button">
                Cek Status Pengerjaan
              </ButtonLink>
              <ButtonLink href="/kontak" className="text-xs button button-blue">
                Hubungi Kami di WhatsApp
              </ButtonLink>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
