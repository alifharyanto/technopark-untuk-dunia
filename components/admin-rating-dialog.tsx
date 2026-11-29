"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  LoaderCircle,
  MessageCircle,
  RefreshCw,
  Star,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { generateRatingLink, type RatingLinkResponse } from "@/lib/api";
import { formatRatingLinkRemaining } from "@/lib/rating-link";

interface AdminRatingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingCode: string | null;
  customerName?: string;
  customerPhone?: string;
}

export function AdminRatingDialog({
  open,
  onOpenChange,
  bookingCode,
  customerName,
  customerPhone,
}: AdminRatingDialogProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<RatingLinkResponse | null>(null);
  const [error, setError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [customMessage, setCustomMessage] = useState("");
  const [remainingLabel, setRemainingLabel] = useState("");

  const buildTemplate = (url: string) => {
    const nameStr = customerName ? customerName.trim() : "Kak";
    return [
      `Halo Kak *${nameStr}*, terima kasih telah mempercayakan pengerjaan pesanan Anda (*${bookingCode}*) di TEFA Untuk Dunia! ✨`,
      ``,
      `Kami senantiasa berusaha memberikan pelayanan dan hasil terbaik. Mohon kesediaan Kakak meluangkan waktu sejenak untuk memberikan penilaian dan rating kepuasan atas hasil pengerjaan kami melalui link resmi berikut:`,
      `⭐ ${url}`,
      ``,
      `*(Catatan: Link berlaku selama 1 jam demi keamanan & validitas data).*`,
      ``,
      `Ulasan dan masukan dari Kakak sangat berarti bagi kami. Terima kasih banyak! 🙏`,
    ].join("\n");
  };

  const loadRatingLink = async (renew = false) => {
    if (!bookingCode) return;
    setLoading(true);
    setError("");
    try {
      const res = await generateRatingLink(bookingCode, renew);
      setData(res);
      if (res.url) {
        setCustomMessage(buildTemplate(res.url));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat link rating.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!data?.expiresAt || data.status !== "active") {
      setRemainingLabel("");
      return;
    }

    const updateRemaining = () => {
      const remaining = formatRatingLinkRemaining(data.expiresAt!);
      setRemainingLabel(remaining);
      if (remaining === "0 menit") {
        setData((current) => current ? { ...current, status: "expired" } : current);
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1_000);
    return () => window.clearInterval(timer);
  }, [data?.expiresAt, data?.status]);

  useEffect(() => {
    if (open && bookingCode) {
      setData(null);
      setCopiedLink(false);
      setCopiedWa(false);
      setCustomMessage("");
      loadRatingLink(false);
    }
  }, [open, bookingCode]);

  const handleCopyLink = async () => {
    if (!data?.url) return;
    try {
      await navigator.clipboard.writeText(data.url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleCopyWaText = async () => {
    if (!customMessage) return;
    try {
      await navigator.clipboard.writeText(customMessage);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleOpenWa = () => {
    if (!customMessage) return;
    const cleanPhone = customerPhone ? customerPhone.replace(/\D/g, "") : "";
    const target = cleanPhone.startsWith("0")
      ? "62" + cleanPhone.slice(1)
      : cleanPhone;
    const waUrl = target
      ? `https://wa.me/${target}?text=${encodeURIComponent(customMessage)}`
      : `https://wa.me/?text=${encodeURIComponent(customMessage)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const isCompleted = data?.status === "completed";
  const isExpired = data?.status === "expired";
  const isActive = data?.status === "active";

  const expiryTimeFormatted = data?.expiresAt
    ? new Date(data.expiresAt).toLocaleTimeString("id-ID", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
      }) + " WIB"
    : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Star size={18} className="fill-amber-500" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">Link Rating Pengerjaan</DialogTitle>
              <DialogDescription className="text-xs">
                Kode: <code className="font-mono font-bold text-foreground">{bookingCode}</code>
                {customerName && ` · ${customerName}`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 space-y-4">
          {loading && (
            <div className="py-8 text-center space-y-2">
              <LoaderCircle size={28} className="animate-spin mx-auto text-amber-500" />
              <p className="text-xs text-muted-foreground">Menyiapkan link rating...</p>
            </div>
          )}

          {!loading && error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* SUDAH DINILAI (COMPLETED) */}
          {!loading && !error && isCompleted && (
            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-sm">
                <CheckCircle2 size={18} />
                <span>Pelanggan Sudah Memberi Penilaian</span>
              </div>
              <div className="flex items-center gap-1.5 py-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={20}
                    className={
                      star <= (data?.rating ?? 0)
                        ? "text-amber-400 fill-amber-400"
                        : "text-zinc-300 dark:text-zinc-700"
                    }
                  />
                ))}
                <span className="ml-2 text-sm font-bold text-foreground">
                  {data?.rating} / 5
                </span>
              </div>
              {data?.review ? (
                <div className="p-3 rounded-lg bg-background/80 border border-emerald-200/60 dark:border-emerald-900/40 text-xs text-foreground italic">
                  &ldquo;{data.review}&rdquo;
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  (Pelanggan tidak menyertakan pesan ulasan tertulis)
                </p>
              )}
              {data?.ratedAt && (
                <p className="text-[11px] text-muted-foreground">
                  Dinilai pada:{" "}
                  {new Date(data.ratedAt).toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">
                🔒 Sesuai aturan, 1 pelanggan hanya bisa memberikan 1 kali penilaian per pengerjaan. Link sudah ditutup.
              </p>
            </div>
          )}

          {/* KADALUARSA (EXPIRED) */}
          {!loading && !error && isExpired && (
            <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/30 space-y-3">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-semibold text-sm">
                <Clock size={18} />
                <span>Link Sebelumnya Telah Kadaluarsa</span>
              </div>
              <p className="text-xs text-foreground leading-relaxed">
                Link rating otomatis kadaluarsa setelah 1 jam untuk mencegah spam. Pelanggan belum memberikan rating.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full gap-2 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40"
                onClick={() => loadRatingLink(true)}
              >
                <RefreshCw size={14} />
                <span>Buat Link Baru (Aktif 1 Jam)</span>
              </Button>
            </div>
          )}

          {/* AKTIF (ACTIVE) */}
          {!loading && !error && isActive && data?.url && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Link Aktif (Berlaku 1 Jam)
                </span>
                <span className="text-muted-foreground flex items-center gap-1">
                  <Clock size={12} /> sisa {remainingLabel || expiryTimeFormatted}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">
                    Template Pesan WhatsApp (Siap Salin & Kirim):
                  </label>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                  >
                    {copiedLink ? (
                      <span className="text-emerald-600 font-medium">Link tersalin!</span>
                    ) : (
                      <>
                        <Copy size={11} /> Salin link saja
                      </>
                    )}
                  </button>
                </div>
                <Textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  rows={7}
                  placeholder="Template pesan WhatsApp..."
                  className="text-xs leading-relaxed font-sans bg-muted/40 focus:bg-background resize-y"
                />
                <p className="text-[11px] text-muted-foreground">
                  💡 Template sudah terisi otomatis dengan nama dan kode pesanan. Admin bisa langsung salin atau sesuaikan kata-katanya.
                </p>
              </div>

              <div className="pt-1 flex flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  className="flex-1 button button-blue gap-2 text-xs py-2.5"
                  onClick={handleCopyWaText}
                >
                  {copiedWa ? (
                    <>
                      <Check size={15} className="text-emerald-300" />
                      <span>Template Berhasil Disalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={15} />
                      <span>Salin Pesan WhatsApp</span>
                    </>
                  )}
                </Button>
                {customerPhone && (
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-1.5 text-xs py-2.5 border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    onClick={handleOpenWa}
                    title="Buka WhatsApp langsung"
                  >
                    <MessageCircle size={15} />
                    <span>Kirim WA</span>
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border">
                <span>Setelah 1 jam tidak dirating, link otomatis expired.</span>
                <button
                  type="button"
                  onClick={() => loadRatingLink(true)}
                  className="text-amber-600 hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                  title="Perpanjang masa aktif 1 jam lagi"
                >
                  <RefreshCw size={11} /> Reset 1 jam
                </button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="pt-2">
          {isActive && data?.url && (
            <a
              href={data.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 mr-auto py-1"
            >
              Buka Link <ExternalLink size={12} className="ml-1" />
            </a>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
