"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Filter,
  LoaderCircle,
  MessageSquare,
  Pencil,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  fetchAdminRatings,
  updateAdminRating,
  deleteAdminRating,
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

export function AdminRatingsView() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<PublicRatingListItem[]>([]);
  const [stats, setStats] = useState<PublicRatingStats>({
    total: 0,
    average: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [starFilter, setStarFilter] = useState<number | undefined>(undefined);
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "visible" | "hidden">("all");

  // Edit dialog state
  const [editingItem, setEditingItem] = useState<PublicRatingListItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editReview, setEditReview] = useState("");
  const [editRating, setEditRating] = useState<number>(5);
  const [editIsHidden, setEditIsHidden] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete dialog state
  const [deletingItem, setDeletingItem] = useState<PublicRatingListItem | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const isHiddenParam =
        visibilityFilter === "visible" ? false : visibilityFilter === "hidden" ? true : "all";
      const res = await fetchAdminRatings({
        star: starFilter,
        isHidden: isHiddenParam,
        search: search.trim() || undefined,
        limit: 100,
      });
      setItems(res.items);
      setStats(res.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat ulasan pelanggan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [starFilter, visibilityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  // Quick toggle visibility
  const handleToggleVisibility = async (item: PublicRatingListItem) => {
    const nextHidden = !item.isHidden;
    try {
      await updateAdminRating(item.id, { isHidden: nextHidden });
      setItems((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, isHidden: nextHidden } : r))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal mengubah status visibilitas ulasan.");
    }
  };

  // Open edit modal
  const handleOpenEdit = (item: PublicRatingListItem) => {
    setEditingItem(item);
    setEditName(item.customerName || "");
    setEditReview(item.review || "");
    setEditRating(item.rating);
    setEditIsHidden(Boolean(item.isHidden));
    setEditError("");
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    setEditSaving(true);
    setEditError("");
    try {
      await updateAdminRating(editingItem.id, {
        customerName: editName.trim(),
        review: editReview.trim(),
        rating: editRating,
        isHidden: editIsHidden,
      });
      setItems((prev) =>
        prev.map((r) =>
          r.id === editingItem.id
            ? {
                ...r,
                customerName: editName.trim(),
                review: editReview.trim(),
                rating: editRating,
                isHidden: editIsHidden,
              }
            : r
        )
      );
      setEditingItem(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Gagal menyimpan perubahan ulasan.");
    } finally {
      setEditSaving(false);
    }
  };

  // Open delete modal
  const handleOpenDelete = (item: PublicRatingListItem) => {
    setDeletingItem(item);
    setDeleteError("");
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeleteSaving(true);
    setDeleteError("");
    try {
      await deleteAdminRating(deletingItem.id);
      setItems((prev) => prev.filter((r) => r.id !== deletingItem.id));
      setDeletingItem(null);
      // reload stats
      loadData();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Gagal menghapus ulasan.");
    } finally {
      setDeleteSaving(false);
    }
  };

  const hiddenCount = items.filter((i) => i.isHidden).length;
  const visibleCount = items.filter((i) => !i.isHidden).length;

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-border rounded-xl p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <Star className="text-amber-500 fill-amber-500" size={20} />
            Kelola Penilaian & Ulasan Pelanggan
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Moderasi ulasan, sensor kata tidak pantas, atau sembunyikan ulasan bermasalah dari halaman publik.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <ButtonLink
            href="/rating"
            target="_blank"
            rel="noreferrer"
            variant="outline"
            size="sm"
            className="text-xs gap-1.5 border-border"
          >
            <ExternalLink size={14} />
            <span>Lihat Halaman Publik (/rating)</span>
          </ButtonLink>
          <Button
            onClick={() => loadData()}
            variant="outline"
            size="sm"
            disabled={loading}
            className="text-xs gap-1.5"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Segarkan</span>
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Star size={20} className="fill-amber-500" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Rata-rata Rating</p>
            <p className="text-xl font-black text-foreground">
              {stats.average > 0 ? stats.average.toFixed(1) : "0"} <span className="text-xs font-normal text-muted-foreground">/ 5.0</span>
            </p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <MessageSquare size={20} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Total Ulasan</p>
            <p className="text-xl font-black text-foreground">{stats.total}</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Tampil di Publik</p>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">{visibleCount}</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Disembunyikan (Moderasi)</p>
            <p className="text-xl font-black text-rose-600 dark:text-rose-400">{hiddenCount}</p>
          </div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Cari nama pelanggan, kode booking, atau teks ulasan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs h-9"
            />
          </div>
          <Button type="submit" size="sm" className="button button-blue text-xs h-9 shrink-0">
            Cari
          </Button>
          {search && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                loadData();
              }}
              className="text-xs h-9 shrink-0"
            >
              Reset
            </Button>
          )}
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border text-xs">
          {/* Star Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground font-medium flex items-center gap-1 mr-1">
              <Filter size={13} /> Bintang:
            </span>
            <Button
              size="sm"
              variant={starFilter === undefined ? "default" : "outline"}
              className={`h-7 px-2.5 text-xs rounded-lg ${
                starFilter === undefined ? "bg-amber-500 hover:bg-amber-600 text-white" : ""
              }`}
              onClick={() => setStarFilter(undefined)}
            >
              Semua
            </Button>
            {[5, 4, 3, 2, 1].map((s) => (
              <Button
                key={s}
                size="sm"
                variant={starFilter === s ? "default" : "outline"}
                className={`h-7 px-2.5 text-xs rounded-lg gap-1 ${
                  starFilter === s ? "bg-amber-500 hover:bg-amber-600 text-white" : ""
                }`}
                onClick={() => setStarFilter(s === starFilter ? undefined : s)}
              >
                <Star size={11} className={starFilter === s ? "fill-white" : "fill-amber-400 text-amber-400"} />
                <span>{s}★</span>
              </Button>
            ))}
          </div>

          {/* Visibility Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground font-medium mr-1">Status:</span>
            <Button
              size="sm"
              variant={visibilityFilter === "all" ? "default" : "outline"}
              className="h-7 px-2.5 text-xs rounded-lg"
              onClick={() => setVisibilityFilter("all")}
            >
              Semua
            </Button>
            <Button
              size="sm"
              variant={visibilityFilter === "visible" ? "default" : "outline"}
              className={`h-7 px-2.5 text-xs rounded-lg ${
                visibilityFilter === "visible" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""
              }`}
              onClick={() => setVisibilityFilter("visible")}
            >
              Publik ({visibleCount})
            </Button>
            <Button
              size="sm"
              variant={visibilityFilter === "hidden" ? "default" : "outline"}
              className={`h-7 px-2.5 text-xs rounded-lg ${
                visibilityFilter === "hidden" ? "bg-rose-600 hover:bg-rose-700 text-white" : ""
              }`}
              onClick={() => setVisibilityFilter("hidden")}
            >
              Disembunyikan ({hiddenCount})
            </Button>
          </div>
        </div>
      </div>

      {/* Ratings List / Table */}
      <div className="space-y-3">
        {loading && (
          <div className="bg-card border border-border rounded-xl py-14 text-center space-y-2">
            <LoaderCircle size={28} className="animate-spin mx-auto text-amber-500" />
            <p className="text-xs text-muted-foreground">Memuat data rating...</p>
          </div>
        )}

        {!loading && error && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="bg-card border border-border rounded-xl p-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <Star size={24} />
            </div>
            <h3 className="text-sm font-semibold text-foreground">Tidak Ada Data Rating</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Tidak ditemukan ulasan yang sesuai dengan filter atau kata kunci pencarian.
            </p>
          </div>
        )}

        {!loading && !error && items.length > 0 && (
          <div className="grid grid-cols-1 gap-3">
            {items.map((item) => {
              const dateFormatted = item.ratedAt
                ? new Date(item.ratedAt).toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })
                : "-";

              return (
                <div
                  key={item.id}
                  className={`bg-card border rounded-xl p-4 sm:p-5 shadow-sm transition-colors ${
                    item.isHidden
                      ? "border-rose-200 dark:border-rose-950 bg-rose-50/20 dark:bg-rose-950/10"
                      : "border-border hover:border-border/80"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    {/* Customer & Rating details */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {item.customerName || "Pelanggan Tanpa Nama"}
                        </span>
                        <code className="text-[11px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                          #{item.bookingCode}
                        </code>
                        {item.serviceType && (
                          <Badge variant="outline" className="text-[10px] py-0 px-2">
                            {item.serviceType}
                          </Badge>
                        )}
                        {item.isHidden ? (
                          <Badge variant="destructive" className="text-[10px] py-0 px-2 gap-1 bg-rose-600">
                            <EyeOff size={10} /> Disembunyikan dari Publik
                          </Badge>
                        ) : (
                          <Badge className="text-[10px] py-0 px-2 gap-1 bg-emerald-600 hover:bg-emerald-700">
                            <Eye size={10} /> Tampil di Publik
                          </Badge>
                        )}
                      </div>

                      {/* Stars */}
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              size={15}
                              className={
                                s <= item.rating
                                  ? "text-amber-400 fill-amber-400"
                                  : "text-zinc-300 dark:text-zinc-700"
                              }
                            />
                          ))}
                        </div>
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                          {STAR_LABELS[item.rating] || `${item.rating} Bintang`}
                        </span>
                        <span className="text-[11px] text-muted-foreground ml-2">
                          · {dateFormatted}
                        </span>
                      </div>

                      {/* Review Comment */}
                      {item.review ? (
                        <div className="p-3 rounded-lg bg-muted/40 border border-border/60 text-xs text-foreground leading-relaxed italic">
                          &ldquo;{item.review}&rdquo;
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground italic">
                          (Tidak ada ulasan tertulis)
                        </p>
                      )}
                    </div>

                    {/* Actions Toolbar */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-end gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-border shrink-0">
                      <Button
                        size="sm"
                        variant={item.isHidden ? "default" : "outline"}
                        className={`text-xs h-8 gap-1.5 ${
                          item.isHidden
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "border-border text-muted-foreground hover:text-foreground"
                        }`}
                        onClick={() => handleToggleVisibility(item)}
                        title={item.isHidden ? "Tampilkan ulasan ini di website publik" : "Sembunyikan ulasan ini dari website publik"}
                      >
                        {item.isHidden ? (
                          <>
                            <Eye size={13} />
                            <span>Tampilkan</span>
                          </>
                        ) : (
                          <>
                            <EyeOff size={13} />
                            <span>Sembunyikan</span>
                          </>
                        )}
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-8 gap-1.5 border-border text-muted-foreground hover:text-foreground"
                        onClick={() => handleOpenEdit(item)}
                        title="Edit ulasan (sensor kata kasar atau perbaiki data)"
                      >
                        <Pencil size={13} />
                        <span>Edit</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs h-8 gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        onClick={() => handleOpenDelete(item)}
                        title="Hapus permanen ulasan ini"
                      >
                        <Trash2 size={13} />
                        <span>Hapus</span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* EDIT RATING DIALOG */}
      <Dialog open={editingItem !== null} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="sm:max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              Edit & Moderasi Ulasan
            </DialogTitle>
            <DialogDescription className="text-xs">
              Ubah ulasan pelanggan untuk menyensor kata-kata tidak pantas atau perbaiki identitas.
            </DialogDescription>
          </DialogHeader>

          {editingItem && (
            <div className="space-y-4 py-2">
              {editError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
                  {editError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Nama Pelanggan:
                </label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Nama pelanggan..."
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Jumlah Bintang:
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setEditRating(star)}
                      className="p-1 rounded hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Star
                        size={22}
                        className={
                          star <= editRating
                            ? "text-amber-400 fill-amber-400"
                            : "text-zinc-300 dark:text-zinc-700"
                        }
                      />
                    </button>
                  ))}
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400 ml-2">
                    {STAR_LABELS[editRating]}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Teks Ulasan / Komentar:
                </label>
                <Textarea
                  value={editReview}
                  onChange={(e) => setEditReview(e.target.value)}
                  placeholder="Teks ulasan pelanggan..."
                  rows={4}
                  className="text-xs resize-y"
                />
                <p className="text-[11px] text-muted-foreground">
                  💡 Anda dapat mengedit kata-kata kasar atau typo demi menjaga etika publikasi.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-border">
                <input
                  type="checkbox"
                  id="edit-is-hidden"
                  checked={editIsHidden}
                  onChange={(e) => setEditIsHidden(e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 border-border focus:ring-rose-500 cursor-pointer"
                />
                <label htmlFor="edit-is-hidden" className="text-xs font-medium cursor-pointer">
                  Sembunyikan dari halaman publik (/rating & /tentang)
                </label>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingItem(null)}
              disabled={editSaving}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveEdit}
              disabled={editSaving}
              className="button button-blue text-xs gap-1.5"
            >
              {editSaving ? (
                <>
                  <LoaderCircle size={14} className="animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Check size={14} />
                  <span>Simpan Perubahan</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION DIALOG */}
      <Dialog open={deletingItem !== null} onOpenChange={(open) => !open && setDeletingItem(null)}>
        <DialogContent className="sm:max-w-md p-6">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mb-2">
              <Trash2 size={20} />
            </div>
            <DialogTitle className="text-base font-semibold text-rose-700 dark:text-rose-400">
              Hapus Penilaian Pelanggan?
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tindakan ini tidak dapat dibatalkan. Ulasan untuk pesanan <strong>{deletingItem?.bookingCode}</strong> akan dihapus permanen dari sistem.
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
              {deleteError}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeletingItem(null)}
              disabled={deleteSaving}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDelete}
              disabled={deleteSaving}
              className="bg-rose-600 hover:bg-rose-700 text-xs gap-1.5"
            >
              {deleteSaving ? (
                <>
                  <LoaderCircle size={14} className="animate-spin" />
                  <span>Menghapus...</span>
                </>
              ) : (
                <>
                  <Trash2 size={14} />
                  <span>Hapus Permanen</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
