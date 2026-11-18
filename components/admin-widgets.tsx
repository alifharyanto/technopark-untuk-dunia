import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Check, ChevronRight, ClipboardList, ImagePlus, MapPin, Package, Plus, Settings2, Trash2, Wrench, X } from "lucide-react";
import { formatRupiah, type Booking, type CatalogItem } from "@/lib/data";

export function MetricCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return <article className="metric-card"><div className="metric-label">{label}<span>{icon}</span></div><strong>{value}</strong></article>;
}

export function MetricCards({ bookings, openBookings, catalogCount, period, periodBookings, completedBookings }: {
  bookings: Booking[];
  openBookings: number;
  catalogCount: number;
  period: string;
  periodBookings: number;
  completedBookings: number;
}) {
  const cards = [
    { label: "BOOKING MASUK", value: periodBookings, icon: <ClipboardList size={16} />, foot: period === "Harian" ? "Hari ini" : "Periode ini", detail: "Total permintaan", tone: "metric-trend", footIcon: <ArrowUpRight size={13} /> },
    { label: "PERLU TINDAKAN", value: openBookings, icon: <Wrench size={16} />, foot: "Perlu ditinjau", detail: "Booking aktif", tone: "metric-warning", footIcon: <i /> },
    { label: "PRODUK & LAYANAN", value: catalogCount, icon: <Package size={16} />, foot: "Katalog aktif", detail: "Item ditawarkan", tone: "metric-trend", footIcon: <ArrowUpRight size={13} /> },
    { label: "SELESAI DITANGANI", value: completedBookings, icon: <Check size={16} />, foot: "Terselesaikan", detail: "Dalam periode ini", tone: "metric-success", footIcon: <Check size={13} /> },
  ];
  return (
    <div className="metric-grid">
      {cards.map((card) => <article className="metric-card" key={card.label}>
        <div className="metric-label">{card.label}<span>{card.icon}</span></div>
        <strong>{card.value}</strong>
        <div className="metric-foot"><span className={card.tone}>{card.footIcon}{card.foot}</span><span>{card.detail}</span></div>
      </article>)}
      <span className="sr-only">{bookings.length} total booking tersimpan.</span>
    </div>
  );
}

export function BookingTable({ bookings, onStatusChange }: { bookings: Booking[]; onStatusChange: (code: string, status: Booking["status"]) => void }) {
  return (
    <div className="table-scroll"><table className="admin-table"><thead><tr><th>KODE / PELANGGAN</th><th>JENIS SERVICE</th><th>WAKTU</th><th>STATUS</th><th>DETAIL</th></tr></thead><tbody>
      {bookings.map((booking) => <tr key={booking.code}>
        <td><div className="booking-customer"><strong>{booking.name}</strong><span>{booking.code} · {booking.phone}</span></div></td>
        <td><span className="booking-mode"><MapPin size={14} />{booking.mode === "visit" ? "Ke lokasi" : "Workshop"}</span></td>
        <td className="date-cell">{new Date(booking.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td>
        <td><select className={`status-select ${booking.status === "Selesai" ? "status-done" : booking.status === "Dikonfirmasi" ? "status-confirmed" : "status-waiting"}`} value={booking.status} onChange={(event) => onStatusChange(booking.code, event.target.value as Booking["status"])} aria-label={`Status booking ${booking.code}`}><option>Menunggu</option><option>Dikonfirmasi</option><option>Selesai</option></select></td>
        <td><Link className="table-link" href={`/admin/page/booking/${encodeURIComponent(booking.code)}/detail`}>Lihat <ArrowUpRight size={13} /></Link></td>
      </tr>)}
      {!bookings.length && <tr><td className="table-empty" colSpan={5}>Belum ada booking yang tercatat.</td></tr>}
    </tbody></table></div>
  );
}

export function CatalogTable({ catalog, onEdit, onDelete }: {
  catalog: CatalogItem[];
  onEdit: (item: CatalogItem) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="table-scroll"><table className="admin-table catalog-table"><thead><tr><th>ITEM</th><th>KATEGORI</th><th>HARGA</th><th>AKSI</th></tr></thead><tbody>
      {catalog.map((item) => <tr key={item.id}>
        <td><div className="catalog-cell"><span className="catalog-thumb" style={{ backgroundImage: `url("${item.image}")` }} /><span><strong>{item.name}</strong><small>{item.description}</small></span></div></td>
        <td><span className="subtle-chip">{item.category}</span></td>
        <td className="price-cell">{formatRupiah(item.price)}</td>
        <td><div className="row-actions"><button className="icon-button" onClick={() => onEdit(item)} title="Ubah item" aria-label={`Ubah ${item.name}`}><Settings2 size={15} /></button><button className="icon-button danger-action" onClick={() => onDelete(item.id)} title="Hapus item" aria-label={`Hapus ${item.name}`}><Trash2 size={15} /></button></div></td>
      </tr>)}
      {!catalog.length && <tr><td className="table-empty" colSpan={4}>Belum ada item. Tambahkan katalog pertama Anda.</td></tr>}
    </tbody></table></div>
  );
}

export function CatalogEditor({ item, onSave, onCancel }: {
  item: CatalogItem | null;
  onSave: (form: FormData) => Promise<void>;
  onCancel: () => void;
}) {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [imageError, setImageError] = useState("");
  const objectUrl = useRef<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);

  function chooseImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setImageError("");
    setSelectedImage(null);
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setPreviewUrl("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setImageError("Pilih file JPG, PNG, atau WebP.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError("Ukuran gambar maksimal 5 MB.");
      event.target.value = "";
      return;
    }
    objectUrl.current = URL.createObjectURL(file);
    setPreviewUrl(objectUrl.current);
    setSelectedImage(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item && !selectedImage) {
      setImageError("Unggah gambar untuk katalog ini.");
      return;
    }
    setSaving(true);
    try {
      await onSave(new FormData(event.currentTarget));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-panel catalog-editor" onSubmit={submit}>
      <div className="admin-panel-head"><div><span className="admin-kicker">{item ? "EDIT ITEM" : "ITEM BARU"}</span><h2>{item ? "Ubah katalog" : "Tambah ke katalog"}</h2></div><button type="button" className="icon-button" onClick={onCancel} aria-label="Tutup formulir"><X size={17} /></button></div>
      <div className="editor-grid">
        <label className="admin-field"><span>Nama item *</span><input name="name" required maxLength={100} defaultValue={item?.name ?? ""} placeholder="Contoh: Service laptop" /></label>
        <label className="admin-field"><span>Kategori *</span><select name="category" defaultValue={item?.category ?? "Produk"}><option>Produk</option><option>Layanan</option></select></label>
        <label className="admin-field"><span>Harga (Rp) *</span><input name="price" type="number" min="0" step="1000" required defaultValue={item?.price ?? ""} placeholder="350000" /></label>
        <label className="admin-field editor-wide"><span>Deskripsi *</span><textarea name="description" rows={3} required maxLength={500} defaultValue={item?.description ?? ""} placeholder="Jelaskan item yang ditawarkan..." /></label>
        <div className="admin-field editor-wide">
          <span>Gambar katalog *{item && <small className="image-optional-label"> · Opsional jika gambar lama tetap dipakai</small>}</span>
          <label className="catalog-image-picker">
            <ImagePlus size={17} />
            <span>{selectedImage ? "Ganti gambar" : "Pilih gambar dari perangkat"}</span>
            <input name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!item} onChange={chooseImage} />
            <span className="image-hint">JPG, PNG, atau WebP · maksimal 5 MB</span>
          </label>
          {(previewUrl || item?.image) && <div className="catalog-upload-preview" style={{ backgroundImage: `url("${previewUrl || item?.image}")` }} role="img" aria-label="Pratinjau gambar katalog" />}
          {selectedImage && <span className="selected-image-name">{selectedImage.name}</span>}
          {imageError && <span className="image-upload-error" role="alert">{imageError}</span>}
        </div>
      </div>
      <div className="editor-actions"><span>Gambar diunggah dan disimpan pada server lokal.</span><button className="button button-blue" type="submit" disabled={saving}>{saving ? "Menyimpan..." : item ? "Simpan perubahan" : "Tambah item"} <ArrowUpRight size={15} /></button></div>
    </form>
  );
}

export function QuickLinks({ pendingCount, onBookings, onAddCatalog }: { pendingCount: number; onBookings: () => void; onAddCatalog: () => void }) {
  return (
    <section className="admin-panel quick-panel">
      <div className="admin-panel-head"><div><span className="admin-kicker">AKSES CEPAT</span><h2>Kelola operasional</h2></div></div>
      <button className="quick-link" onClick={onBookings}><span className="quick-icon"><ClipboardList size={17} /></span><span><strong>Kelola booking</strong><small>{pendingCount} permintaan membutuhkan tindak lanjut</small></span><ChevronRight size={16} /></button>
      <button className="quick-link" onClick={onAddCatalog}><span className="quick-icon"><Plus size={17} /></span><span><strong>Tambah katalog</strong><small>Tambahkan produk atau layanan baru</small></span><ChevronRight size={16} /></button>
      <Link className="quick-link" href="/"><span className="quick-icon"><ArrowDownRight size={17} /></span><span><strong>Lihat website</strong><small>Buka halaman Untuk Dunia</small></span><ChevronRight size={16} /></Link>
    </section>
  );
}
