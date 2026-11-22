import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronRight, ClipboardList, ExternalLink, Grid2X2, ImagePlus, List, LoaderCircle, MapPin, Package, Pencil, Settings2, Trash2, X } from "lucide-react";
import { formatRupiah, type Booking, type BookingCustomerDetails, type CatalogItem } from "@/lib/data";
import { editBookingCustomer } from "@/lib/api";
import { DataTable, EmptyState, StatusBadge } from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

export function BookingTable({
  bookings,
  onStatusChange,
  onBookingChange,
  isLoading = false,
  emptyTitle = "Belum ada booking",
  emptyDescription = "Permintaan service yang masuk akan tampil di sini.",
}: {
  bookings: Booking[];
  onStatusChange: (code: string, status: Booking["status"]) => void;
  onBookingChange: (booking: Booking) => void;
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [customerDraft, setCustomerDraft] = useState<BookingCustomerDetails | null>(null);
  const [customerSaving, setCustomerSaving] = useState(false);
  const [customerError, setCustomerError] = useState("");

  function openBooking(booking: Booking) {
    setSelectedBooking(booking);
  }

  function startEditingCustomer(booking: Booking) {
    setEditingBooking(booking);
    setCustomerDraft({
      name: booking.name,
      phone: booking.phone,
      email: booking.email,
      address: booking.address,
    });
    setCustomerError("");
  }

  async function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingBooking || !customerDraft) return;
    setCustomerSaving(true);
    setCustomerError("");
    try {
      const updatedBooking = await editBookingCustomer(editingBooking.code, {
        name: customerDraft.name.trim(),
        phone: customerDraft.phone.trim(),
        email: customerDraft.email.trim(),
        address: customerDraft.address.trim(),
      });
      if (selectedBooking?.code === updatedBooking.code) setSelectedBooking(updatedBooking);
      setEditingBooking(null);
      setCustomerDraft(null);
      onBookingChange(updatedBooking);
    } catch (error) {
      setCustomerError(error instanceof Error ? error.message : "Data pelanggan gagal disimpan.");
    } finally {
      setCustomerSaving(false);
    }
  }

  return (
    <>
      <DataTable className="admin-table booking-table">
        <TableHeader>
          <TableRow>
            <TableHead>Pelanggan</TableHead>
            <TableHead>Layanan</TableHead>
            <TableHead>Waktu masuk</TableHead>
            <TableHead>Status</TableHead>
            <TableHead><span className="sr-only">Aksi</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && Array.from({ length: 4 }, (_, index) => (
            <TableRow key={`loading-${index}`}>
              {Array.from({ length: 5 }, (_, cell) => <TableCell key={cell}><Skeleton className="admin-table-skeleton" /></TableCell>)}
            </TableRow>
          ))}
          {!isLoading && bookings.map((booking) => (
            <TableRow key={booking.code}>
              <TableCell>
                <div className="booking-customer">
                  <strong>{booking.name}</strong>
                  <span>{booking.phone}</span>
                  <code>{booking.code}</code>
                </div>
              </TableCell>
              <TableCell><span className="booking-mode"><MapPin size={15} />{booking.mode === "visit" ? "Ke lokasi" : "Workshop"}</span></TableCell>
              <TableCell className="date-cell">{new Date(booking.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</TableCell>
              <TableCell>
                <div className="booking-status-control">
                  <Select value={booking.status} onValueChange={(value) => {
                    if (value === "Menunggu" || value === "Dikonfirmasi" || value === "Selesai") onStatusChange(booking.code, value);
                  }}>
                    <SelectTrigger className={`booking-status-select ${booking.status === "Menunggu" ? "waiting" : booking.status === "Dikonfirmasi" ? "confirmed" : "completed"}`} aria-label={`Ubah status booking ${booking.code}`}>
                      <span className="booking-status-select-dot" aria-hidden="true" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Menunggu">Menunggu</SelectItem>
                      <SelectItem value="Dikonfirmasi">Dikonfirmasi</SelectItem>
                      <SelectItem value="Selesai">Selesai</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </TableCell>
              <TableCell>
                <div className="booking-row-actions">
                  <Button type="button" variant="outline" size="sm" className="booking-edit-button" onClick={() => startEditingCustomer(booking)} aria-label={`Edit data pelanggan ${booking.code}`}>
                    <Pencil size={14} />Edit
                  </Button>
                  <Button type="button" variant="ghost" size="sm" className="booking-detail-button" onClick={() => openBooking(booking)} aria-label={`Lihat detail booking ${booking.code}`}>
                    Detail <ArrowUpRight size={15} />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && !bookings.length && (
            <TableRow><TableCell colSpan={5}><EmptyState icon={<ClipboardList size={20} />} title={emptyTitle} description={emptyDescription} /></TableCell></TableRow>
          )}
        </TableBody>
      </DataTable>
      <Dialog open={editingBooking !== null} onOpenChange={(open) => {
        if (!open && customerSaving) return;
        if (!open) {
          setEditingBooking(null);
          setCustomerDraft(null);
          setCustomerError("");
        }
      }}>
        <DialogContent className="booking-edit-dialog">
          {editingBooking && customerDraft && (
            <>
              <DialogHeader>
                <DialogTitle>Edit data pelanggan</DialogTitle>
                <DialogDescription>
                  Kode booking <code>{editingBooking.code}</code> tetap dan tidak dapat diubah.
                </DialogDescription>
              </DialogHeader>
              <form className="booking-customer-edit-form" onSubmit={(event) => void saveCustomer(event)}>
                <div className="booking-customer-edit-fields">
                  <Label htmlFor="booking-customer-name">Nama pelanggan</Label>
                  <Input id="booking-customer-name" value={customerDraft.name} maxLength={100} onChange={(event) => setCustomerDraft({ ...customerDraft, name: event.target.value })} required />
                  <Label htmlFor="booking-customer-phone">Nomor telepon</Label>
                  <Input id="booking-customer-phone" type="tel" value={customerDraft.phone} maxLength={25} onChange={(event) => setCustomerDraft({ ...customerDraft, phone: event.target.value })} required />
                  <Label htmlFor="booking-customer-email">Email</Label>
                  <Input id="booking-customer-email" type="email" value={customerDraft.email} maxLength={160} onChange={(event) => setCustomerDraft({ ...customerDraft, email: event.target.value })} />
                  <Label htmlFor="booking-customer-address">Alamat service</Label>
                  <Textarea id="booking-customer-address" value={customerDraft.address} maxLength={400} rows={3} onChange={(event) => setCustomerDraft({ ...customerDraft, address: event.target.value })} required />
                </div>
                {customerError && <p className="booking-customer-edit-error" role="alert">{customerError}</p>}
                <DialogFooter className="booking-customer-edit-actions">
                  <Button type="button" variant="outline" disabled={customerSaving} onClick={() => { setEditingBooking(null); setCustomerDraft(null); setCustomerError(""); }}>Batal</Button>
                  <Button type="submit" className="button button-dark" disabled={customerSaving}>
                    {customerSaving ? <><LoaderCircle size={15} className="booking-save-spinner" />Menyimpan...</> : "Simpan perubahan"}
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Sheet open={selectedBooking !== null} onOpenChange={(open) => {
        if (!open) setSelectedBooking(null);
      }}>
        <SheetContent side="right" className="admin-detail-sheet">
          {selectedBooking && (
            <>
              <SheetHeader className="admin-detail-sheet-header">
                <span className="admin-eyebrow">DETAIL PERMINTAAN</span>
                <SheetTitle>{selectedBooking.name}</SheetTitle>
                <SheetDescription><code>{selectedBooking.code}</code></SheetDescription>
              </SheetHeader>
              <div className="admin-detail-sheet-content">
                <div className="admin-detail-status"><span>Status booking</span><StatusBadge status={selectedBooking.status} /></div>
                <dl className="admin-detail-facts">
                  <div><dt>Nomor telepon</dt><dd>{selectedBooking.phone}</dd></div>
                  <div><dt>Email</dt><dd>{selectedBooking.email || "Tidak dicantumkan"}</dd></div>
                  <div><dt>Metode service</dt><dd>{selectedBooking.mode === "visit" ? "Teknisi ke lokasi" : "Antar ke workshop"}</dd></div>
                  <div><dt>Waktu permintaan</dt><dd>{new Date(selectedBooking.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</dd></div>
                  <div><dt>Alamat service</dt><dd>{selectedBooking.address}</dd></div>
                  <div><dt>Permasalahan</dt><dd>{selectedBooking.problem}</dd></div>
                </dl>
                {selectedBooking.media.length > 0 && (
                  <div className="admin-detail-media">
                    <h3>Lampiran</h3>
                    {selectedBooking.media.map((source, index) => source.startsWith("data:video/")
                      ? <video key={index} controls preload="metadata" src={source} />
                      : <a key={index} href={source} target="_blank" rel="noreferrer">Buka lampiran {index + 1}<ExternalLink size={14} /></a>)}
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

export function CatalogTable({ catalog, onEdit, onDelete, isLoading = false }: {
  catalog: CatalogItem[];
  onEdit: (item: CatalogItem) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
}) {
  const [display, setDisplay] = useState<"grid" | "table">("grid");

  return (
    <div className="catalog-view">
      <div className="catalog-view-toolbar">
        <span>{catalog.length} item ditampilkan</span>
        <div className="catalog-view-toggle" role="group" aria-label="Tampilan katalog">
          <Button type="button" size="icon-sm" variant={display === "grid" ? "secondary" : "ghost"} aria-label="Tampilan kartu" aria-pressed={display === "grid"} onClick={() => setDisplay("grid")}><Grid2X2 size={16} /></Button>
          <Button type="button" size="icon-sm" variant={display === "table" ? "secondary" : "ghost"} aria-label="Tampilan tabel" aria-pressed={display === "table"} onClick={() => setDisplay("table")}><List size={17} /></Button>
        </div>
      </div>
      {isLoading ? (
        <div className="catalog-card-grid">
          {Array.from({ length: 3 }, (_, index) => <Card className="catalog-product-card" key={index}><Skeleton className="catalog-card-skeleton-image" /><div className="catalog-product-body"><Skeleton className="catalog-card-skeleton-line" /><Skeleton className="catalog-card-skeleton-line" /><Skeleton className="catalog-card-skeleton-line short" /></div></Card>)}
        </div>
      ) : !catalog.length ? (
        <EmptyState icon={<Package size={20} />} title="Katalog masih kosong" description="Tambahkan produk atau layanan agar tampil di website." />
      ) : display === "grid" ? (
        <div className="catalog-card-grid">
          {catalog.map((item) => (
            <Card className="catalog-product-card" key={item.id}>
              <div className="catalog-product-image" style={{ backgroundImage: `url("${item.image}")` }} role="img" aria-label={item.name} />
              <div className="catalog-product-body">
                <div className="catalog-product-meta"><span>{item.category}</span><StatusBadge status="Tampil" /></div>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <strong className="catalog-product-price">{formatRupiah(item.price)}</strong>
                <div className="catalog-product-actions">
                  <Button type="button" variant="outline" size="sm" onClick={() => onEdit(item)}><Settings2 size={15} />Ubah</Button>
                  <Button type="button" variant="ghost" size="icon-sm" className="danger-action" onClick={() => onDelete(item.id)} aria-label={`Hapus ${item.name}`}><Trash2 size={16} /></Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <DataTable className="admin-table catalog-table">
          <TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Kategori</TableHead><TableHead>Harga</TableHead><TableHead>Status</TableHead><TableHead>Aksi</TableHead></TableRow></TableHeader>
          <TableBody>
            {catalog.map((item) => (
              <TableRow key={item.id}>
                <TableCell><div className="catalog-cell"><span className="catalog-thumb" style={{ backgroundImage: `url("${item.image}")` }} role="img" aria-label={item.name} /><span><strong>{item.name}</strong><small>{item.description}</small></span></div></TableCell>
                <TableCell>{item.category}</TableCell>
                <TableCell className="price-cell">{formatRupiah(item.price)}</TableCell>
                <TableCell><StatusBadge status="Tampil" /></TableCell>
                <TableCell><div className="row-actions"><Button variant="ghost" size="icon-sm" onClick={() => onEdit(item)} title="Ubah item" aria-label={`Ubah ${item.name}`}><Settings2 size={16} /></Button><Button variant="ghost" size="icon-sm" className="danger-action" onClick={() => onDelete(item.id)} title="Hapus item" aria-label={`Hapus ${item.name}`}><Trash2 size={16} /></Button></div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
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
    <Card className="admin-panel catalog-editor">
      <form onSubmit={submit}>
      <div className="admin-panel-head"><div><span className="admin-kicker">{item ? "EDIT ITEM" : "ITEM BARU"}</span><h2>{item ? "Ubah katalog" : "Tambah ke katalog"}</h2></div><Button variant="ghost" size="icon" type="button" className="icon-button" onClick={onCancel} aria-label="Tutup formulir"><X size={17} /></Button></div>
      <div className="editor-grid">
        <Label className="admin-field"><span>Nama item *</span><Input name="name" required maxLength={100} defaultValue={item?.name ?? ""} placeholder="Contoh: Service laptop" /></Label>
        <div className="admin-field"><Label id="catalog-category-label">Kategori *</Label><Select name="category" defaultValue={item?.category ?? "Produk"}><SelectTrigger aria-labelledby="catalog-category-label"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Produk">Produk</SelectItem><SelectItem value="Layanan">Layanan</SelectItem></SelectContent></Select></div>
        <Label className="admin-field"><span>Harga (Rp) *</span><Input name="price" type="number" min="0" step="1000" required defaultValue={item?.price ?? ""} placeholder="350000" /></Label>
        <Label className="admin-field"><span>Stok *</span><Input name="stock" type="number" min="0" max="999999" required defaultValue={item?.stock ?? 0} /></Label>
        <Label className="admin-field editor-wide"><span>Deskripsi *</span><Textarea name="description" rows={3} required maxLength={500} defaultValue={item?.description ?? ""} placeholder="Jelaskan item yang ditawarkan..." /></Label>
        <div className="admin-field editor-wide">
          <span>Gambar katalog *{item && <small className="image-optional-label"> · Opsional jika gambar lama tetap dipakai</small>}</span>
          <label className="catalog-image-picker">
            <ImagePlus size={17} />
            <span>{selectedImage ? "Ganti gambar" : "Pilih gambar dari perangkat"}</span>
            <Input name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!item} onChange={chooseImage} />
            <span className="image-hint">JPG, PNG, atau WebP · maksimal 5 MB</span>
          </label>
          {(previewUrl || item?.image) && <div className="catalog-upload-preview" style={{ backgroundImage: `url("${previewUrl || item?.image}")` }} role="img" aria-label="Pratinjau gambar katalog" />}
          {selectedImage && <span className="selected-image-name">{selectedImage.name}</span>}
          {imageError && <span className="image-upload-error" role="alert">{imageError}</span>}
        </div>
      </div>
      <div className="editor-actions"><span>Gambar diunggah dan disimpan pada server lokal.</span><Button className="button button-blue" type="submit" disabled={saving}>{saving ? "Menyimpan..." : item ? "Simpan perubahan" : "Tambah item"} <ArrowUpRight size={15} /></Button></div>
      </form>
    </Card>
  );
}

export function QuickLinks({ pendingCount, onBookings, onAddCatalog }: { pendingCount: number; onBookings: () => void; onAddCatalog: () => void }) {
  return (
    <section className="admin-panel quick-panel">
      <div className="admin-panel-head"><div><h2>Perlu tindakan</h2><p>Langkah berikutnya untuk tim.</p></div></div>
      <Button variant="ghost" className="quick-link" onClick={onBookings}>
        <ClipboardList size={18} />
        <span><strong>Booking menunggu</strong><small>{pendingCount} permintaan perlu ditinjau</small></span>
        {pendingCount > 0 && <span className="quick-count">{pendingCount}</span>}
        <ChevronRight size={16} />
      </Button>
      <Button variant="ghost" className="quick-link" onClick={onAddCatalog}>
        <Package size={18} />
        <span><strong>Perbarui katalog</strong><small>Tambahkan produk atau layanan</small></span>
        <ChevronRight size={16} />
      </Button>
      <ButtonLink className="quick-link" href="/" variant="ghost">
        <ExternalLink size={18} />
        <span><strong>Lihat website</strong><small>Buka halaman Untuk Dunia</small></span>
        <ChevronRight size={16} />
      </ButtonLink>
    </section>
  );
}
