"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { AlertCircle, FileText, LoaderCircle, XCircle } from "lucide-react";
import type { Booking } from "@/lib/data";
import { formatRupiah } from "@/lib/data";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const COMMON_CANCEL_REASONS = [
  "Kertas habis",
  "File tidak dapat dibuka / rusak",
  "Format file tidak didukung",
  "File kosong / salah kirim",
];

export function CancelBookingDialog({
  booking,
  open,
  onOpenChange,
  onConfirmCancel,
}: {
  booking: Booking | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmCancel: (code: string, reason: string) => Promise<void> | void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
      setLoading(false);
    }
  }, [open, booking]);

  if (!booking) return null;

  async function handleFormSubmit(e?: FormEvent<HTMLFormElement>) {
    if (e) e.preventDefault();
    if (!reason.trim()) {
      setError("Alasan pembatalan wajib diisi.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (!booking) return;
      await onConfirmCancel(booking.code, reason.trim());
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membatalkan pesanan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!loading) onOpenChange(next); }}>
      <DialogContent className="w-full sm:max-w-2xl md:max-w-3xl lg:max-w-4xl p-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
        {/* Header - Bersih, elegan, tanpa warna pink */}
        <DialogHeader className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 flex flex-row items-center gap-3.5 text-left">
          <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 border border-red-200/80 dark:border-red-900/60 shadow-xs">
            <XCircle size={22} className="stroke-[2.25]" />
          </div>
          <div>
            <DialogTitle className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Batalkan Pesanan Printing
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Konfirmasi pembatalan dan masukkan alasan pembatalan yang akan disampaikan ke pelanggan.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleFormSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Kolom Kiri: Rincian Data Pesanan */}
            <div className="md:col-span-6 flex flex-col gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Rincian Pesanan
              </span>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-3 text-sm">
                {/* [NOMOR PESANAN] */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800/60 pb-2.5">
                  <span className="text-xs text-slate-500 font-medium">Nomor Pesanan</span>
                  <code className="font-mono font-bold text-xs sm:text-sm bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-2 py-0.5 rounded-md text-slate-900 dark:text-slate-100 shadow-2xs">
                    {booking.code}
                  </code>
                </div>

                {/* [NAMA PEMBELI] */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800/60 pb-2.5">
                  <span className="text-xs text-slate-500 font-medium">Pemesan</span>
                  <div className="text-right">
                    <span className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
                      {booking.name}
                    </span>
                    {(booking.whatsapp || booking.phone) && (
                      <span className="block text-xs font-mono text-slate-500">
                        {booking.whatsapp || booking.phone}
                      </span>
                    )}
                  </div>
                </div>

                {/* [JUMLAH PRINT] */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800/60 pb-2.5">
                  <span className="text-xs text-slate-500 font-medium">Jumlah Print</span>
                  <div className="text-right">
                    <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                      {booking.printSheets ?? 0} lembar
                    </span>
                    <span className="text-xs text-slate-500 ml-1.5 font-medium">
                      ({formatRupiah(booking.printTotalPrice ?? 0)})
                    </span>
                  </div>
                </div>

                {/* [DESKRIPSI] */}
                <div className="space-y-1 border-b border-slate-200/60 dark:border-slate-800/60 pb-2.5">
                  <span className="text-xs text-slate-500 font-medium block">Deskripsi / Catatan</span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800/60 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 leading-relaxed max-h-24 overflow-y-auto">
                    {booking.printDescription || (booking.problem || "Tidak ada deskripsi tambahan")}
                  </p>
                </div>

                {/* [GAMBAR PRINT] */}
                <div className="space-y-1.5">
                  <span className="text-xs text-slate-500 font-medium block">
                    Berkas Print ({booking.media.length} berkas)
                  </span>
                  {booking.media.length > 0 ? (
                    <div className="flex items-center gap-2 overflow-x-auto py-1">
                      {booking.media.map((src, index) => {
                        const isImg = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(src) || src.startsWith("data:image/");
                        return (
                          <div
                            key={src}
                            className="relative w-14 h-14 shrink-0 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center group"
                          >
                            {isImg ? (
                              <Image
                                src={src}
                                alt={`Preview ${index + 1}`}
                                fill
                                className="object-cover"
                                sizes="56px"
                              />
                            ) : (
                              <div className="flex flex-col items-center justify-center text-[10px] text-slate-500 p-1 text-center">
                                <FileText size={16} className="mb-0.5 text-slate-400" />
                                <span className="truncate max-w-[46px]">File {index + 1}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">Tidak ada lampiran gambar/berkas.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Input Alasan Pembatalan & Aksi */}
            <div className="md:col-span-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cancel-reason" className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Alasan Dibatalkan <span className="text-red-500">*</span>
                  </Label>
                  <span className="text-[11px] text-slate-400">Wajib diisi</span>
                </div>

                <Textarea
                  id="cancel-reason"
                  placeholder="Ketik alasan pembatalan... (misal: Kertas habis, file tidak dapat dibuka, format salah)"
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (error) setError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (reason.trim() && !loading) {
                        handleFormSubmit();
                      }
                    }
                  }}
                  required
                  autoFocus
                  rows={4}
                  className="w-full text-sm resize-none rounded-xl border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-3 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 leading-relaxed"
                />

                {/* Quick Chips Alasan */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                    Pilih cepat alasan umum:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {COMMON_CANCEL_REASONS.map((item) => (
                      <button
                        type="button"
                        key={item}
                        onClick={() => {
                          setReason(item);
                          if (error) setError("");
                        }}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer text-left font-medium"
                      >
                        + {item}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  Tekan <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border text-[10px] font-mono font-semibold">Enter</kbd> untuk langsung membatalkan pesanan.
                </p>

                {error && (
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs">
                    <AlertCircle size={15} className="shrink-0 text-red-600" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons - Solid Merah & Putih Jelas */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200/80 dark:border-slate-800 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={() => onOpenChange(false)}
                  className="rounded-xl px-4 font-medium"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={loading || !reason.trim()}
                  className="rounded-xl px-5 font-semibold transition-all shadow-sm"
                  style={{
                    backgroundColor: reason.trim() ? "#dc2626" : "#ef4444",
                    color: "#ffffff",
                    opacity: reason.trim() ? 1 : 0.65,
                  }}
                >
                  {loading ? (
                    <>
                      <LoaderCircle size={15} className="animate-spin mr-1.5" />
                      Membatalkan...
                    </>
                  ) : (
                    <span className="font-semibold text-white" style={{ color: "#ffffff" }}>
                      Batalkan Pesanan (Enter)
                    </span>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
