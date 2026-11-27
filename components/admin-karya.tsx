"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, BriefcaseBusiness, ImagePlus, Plus, Save, Trash2, X } from "lucide-react";
import {
  deleteKaryaAction,
  listAdminKaryaAction,
  reorderKaryaAction,
  saveKaryaAction,
} from "@/app/actions/karya";
import type { KaryaItem } from "@/lib/data";
import { createKaryaSlug } from "@/lib/karya-slug";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin-ui";
import { Skeleton } from "@/components/ui/skeleton";

type KaryaDraft = Pick<KaryaItem, "title" | "summary" | "content" | "coverImage" | "category" | "creatorName" | "creatorTeam" | "creatorClass" | "creatorUnit" | "creatorBatch" | "projectDate" | "status">;

export function AdminKaryaManager() {
  const [items, setItems] = useState<KaryaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorItem, setEditorItem] = useState<KaryaItem | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadItems() {
    setLoading(true);
    setError("");
    try {
      setItems(await listAdminKaryaAction());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Daftar karya gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    listAdminKaryaAction()
      .then((result) => {
        if (active) setItems(result);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Daftar karya gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function saveDraft(draft: KaryaDraft, imageFile: File | null) {
    setError("");
    setNotice("");
    setSaving(true);
    let uploadedImage: string | null = null;
    try {
      if (imageFile) {
        const formData = new FormData();
        formData.set("image", imageFile);
        const response = await fetch("/api/admin/karya/image", { method: "POST", body: formData });
        const result: unknown = await response.json();
        if (!response.ok || !result || typeof result !== "object" || !("image" in result) || typeof result.image !== "string") {
          const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
            ? result.error
            : "Gambar karya gagal diunggah.";
          throw new Error(message);
        }
        uploadedImage = result.image;
      }

      const saved = await saveKaryaAction({
        ...draft,
        id: editorItem?.id,
        coverImage: uploadedImage ?? draft.coverImage,
      });
      setItems((current) => editorItem
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved].sort((left, right) => left.displayOrder - right.displayOrder));
      setEditorItem(undefined);
      setNotice(editorItem ? "Perubahan karya disimpan." : "Karya baru disimpan.");
    } catch (reason) {
      if (uploadedImage) {
        const cleanupResponse = await fetch("/api/admin/karya/image", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: uploadedImage }),
        }).catch((cleanupError: unknown) => {
          console.error("Gambar karya gagal dibersihkan setelah penyimpanan gagal.", cleanupError);
          return null;
        });
        if (cleanupResponse && !cleanupResponse.ok) {
          console.error("Gambar karya gagal dibersihkan setelah penyimpanan gagal.", await cleanupResponse.text());
        }
      }
      setError(reason instanceof Error ? reason.message : "Karya gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function removeItem(item: KaryaItem) {
    if (!window.confirm(`Hapus karya “${item.title}”?`)) return;
    setError("");
    setNotice("");
    try {
      await deleteKaryaAction(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setNotice("Karya berhasil dihapus.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Karya gagal dihapus.");
    }
  }

  async function moveItem(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const next = [...items];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    setMovingId(items[index].id);
    setError("");
    try {
      await reorderKaryaAction(next.map((item) => item.id));
      setItems(next.map((item, order) => ({ ...item, displayOrder: order + 1 })));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Urutan karya gagal disimpan.");
    } finally {
      setMovingId(null);
    }
  }

  return (
    <>
      <PageHeader
        breadcrumb="Karya"
        title="Karya"
        description="Kelola studi kasus dan proyek yang tampil di website."
        actions={<Button type="button" className="button button-dark" onClick={() => setEditorItem(null)}><Plus size={16} />Tambah karya</Button>}
      />
      {error && <Alert variant="destructive" className="admin-notice error-notice"><AlertDescription>{error}</AlertDescription></Alert>}
      {notice && <Alert className="admin-notice" role="status"><AlertDescription>{notice}</AlertDescription></Alert>}
      {editorItem !== undefined && (
        <KaryaEditor
          key={editorItem?.id ?? "new-karya"}
          item={editorItem}
          saving={saving}
          onSave={saveDraft}
          onCancel={() => { setEditorItem(undefined); setError(""); }}
        />
      )}
      <section className="admin-panel full-panel karya-admin-panel">
        <div className="admin-panel-head">
          <div><h2>Daftar karya</h2><p>{items.length} entri · atur urutan dari tombol panah.</p></div>
        </div>
        {loading ? (
          <div className="karya-admin-skeleton" aria-label="Memuat daftar karya">
            {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} />)}
          </div>
        ) : error && items.length === 0 ? (
          <EmptyState icon={<BriefcaseBusiness size={20} />} title="Karya gagal dimuat" description={error} action={<Button type="button" variant="outline" onClick={() => void loadItems()}>Coba lagi</Button>} />
        ) : items.length ? (
          <div className="karya-admin-list">
            {items.map((item, index) => (
              <article className="karya-admin-row" key={item.id}>
                <div className="karya-admin-cover">
                  {item.coverImage
                    ? <Image src={item.coverImage} alt="" fill sizes="72px" />
                    : <ImagePlus size={20} aria-hidden="true" />}
                </div>
                <div className="karya-admin-copy">
                  <strong>{item.title}</strong>
                  <code>/{item.slug}</code>
                  <div className="karya-admin-meta text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                    <span>{item.category}</span>
                    {(item.creatorName || item.creatorTeam) && (
                      <span>
                        · {item.creatorName ? <>Siswa: <strong>{item.creatorName}</strong></> : null}
                        {item.creatorTeam ? ` (Tim: ${item.creatorTeam})` : ""}
                        {item.creatorClass ? ` (${item.creatorClass})` : ""}
                        {item.creatorUnit ? ` · Unit: ${item.creatorUnit}` : ""}
                        {item.creatorBatch ? ` · Angkatan ${item.creatorBatch}` : ""}
                      </span>
                    )}
                  </div>
                </div>
                <StatusBadge status={item.status === "published" ? "Terbit" : "Draf"} />
                <div className="karya-admin-actions">
                  <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0 || movingId !== null} onClick={() => void moveItem(index, -1)} aria-label={`Naikkan ${item.title}`}><ArrowUp size={16} /></Button>
                  <Button type="button" variant="ghost" size="icon-sm" disabled={index === items.length - 1 || movingId !== null} onClick={() => void moveItem(index, 1)} aria-label={`Turunkan ${item.title}`}><ArrowDown size={16} /></Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setEditorItem(item)}>Ubah</Button>
                  <Button type="button" variant="ghost" size="icon-sm" className="danger-action" onClick={() => void removeItem(item)} aria-label={`Hapus ${item.title}`}><Trash2 size={16} /></Button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState icon={<BriefcaseBusiness size={20} />} title="Belum ada karya" description="Tambahkan proyek atau perbaikan yang bisa dibagikan kepada pengunjung." action={<Button type="button" onClick={() => setEditorItem(null)}><Plus size={16} />Tambah karya pertama</Button>} />
        )}
      </section>
    </>
  );
}

function KaryaEditor({
  item,
  saving,
  onSave,
  onCancel,
}: {
  item: KaryaItem | null;
  saving: boolean;
  onSave: (draft: KaryaDraft, imageFile: File | null) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(item?.coverImage ?? "");
  const [imageError, setImageError] = useState("");
  const objectUrl = useRef<string | null>(null);

  useEffect(() => () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);

  function chooseImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setImageError("");
    setImageFile(null);
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    if (!file) return;
    const isAllowedType =
      ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type.toLowerCase()) ||
      /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!isAllowedType) {
      setImageError("Pilih file JPG, PNG, atau WebP.");
      event.target.value = "";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setImageError("Ukuran gambar maksimal 20 MB.");
      event.target.value = "";
      return;
    }
    objectUrl.current = URL.createObjectURL(file);
    setPreview(objectUrl.current);
    setImageFile(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const status = formData.get("status");
    const projectDate = String(formData.get("projectDate") ?? "").trim();
    if (status !== "draft" && status !== "published") {
      setImageError("Pilih status karya yang valid.");
      return;
    }
    if (status === "published" && !imageFile && !item?.coverImage) {
      setImageError("Unggah gambar cover sebelum menerbitkan karya.");
      return;
    }
    setImageError("");
    await onSave({
      title: title.trim(),
      summary: String(formData.get("summary") ?? "").trim(),
      content: String(formData.get("content") ?? "").trim(),
      coverImage: item?.coverImage ?? null,
      category: String(formData.get("category") ?? "").trim(),
      creatorName: String(formData.get("creatorName") ?? "").trim(),
      creatorTeam: String(formData.get("creatorTeam") ?? "").trim(),
      creatorClass: String(formData.get("creatorClass") ?? "").trim(),
      creatorUnit: String(formData.get("creatorUnit") ?? "").trim(),
      creatorBatch: String(formData.get("creatorBatch") ?? "").trim(),
      projectDate: projectDate || null,
      status,
    }, imageFile);
  }

  return (
    <section className="admin-panel karya-editor">
      <form onSubmit={submit}>
        <div className="admin-panel-head">
          <div><span className="admin-kicker">{item ? "UBAH KARYA" : "KARYA BARU"}</span><h2>{item ? "Edit karya" : "Tambah karya"}</h2></div>
          <Button type="button" variant="ghost" size="icon" aria-label="Tutup form karya" onClick={onCancel}><X size={17} /></Button>
        </div>
        <div className="karya-editor-grid">
          <Label className="admin-field"><span>Judul proyek *</span><Input name="title" value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={160} required /></Label>
          <div className="admin-field"><span>Slug otomatis</span><code className="karya-slug-preview">/karya/{createKaryaSlug(title || "judul-karya")}</code><small>Slug diperbarui dari judul dan alamat lama diarahkan otomatis.</small></div>
          <Label className="admin-field"><span>Ringkasan *</span><Textarea name="summary" defaultValue={item?.summary ?? ""} minLength={10} maxLength={320} rows={2} required /></Label>
          <Label className="admin-field"><span>Detail pekerjaan *</span><Textarea name="content" defaultValue={item?.content ?? ""} minLength={20} maxLength={20000} rows={5} required /></Label>
          <Label className="admin-field"><span>Kategori *</span><Input name="category" defaultValue={item?.category ?? ""} maxLength={80} placeholder="Contoh: Perbaikan laptop" required /></Label>

          {/* Data Pembuat Karya */}
          <div className="karya-image-field rounded-lg border border-border/80 bg-muted/20 p-4 space-y-3">
            <div className="font-semibold text-xs text-foreground uppercase tracking-wider flex items-center gap-2">
              <span>Data Siswa / Tim Pembuat Karya</span>
              <small className="text-muted-foreground normal-case">(Nama Siswa, Tim, Unit, Kelas, Angkatan)</small>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              <Label className="admin-field">
                <span>Nama Siswa</span>
                <Input
                  name="creatorName"
                  defaultValue={item?.creatorName ?? ""}
                  maxLength={120}
                  placeholder="Contoh: Muhammad Rizky"
                />
              </Label>
              <Label className="admin-field">
                <span>Nama Tim <small className="text-muted-foreground font-normal">(Opsional)</small></span>
                <Input
                  name="creatorTeam"
                  defaultValue={item?.creatorTeam ?? ""}
                  maxLength={120}
                  placeholder="Contoh: Tim Inovasi RPL"
                />
              </Label>
              <Label className="admin-field">
                <span>Unit</span>
                <Input
                  name="creatorUnit"
                  defaultValue={item?.creatorUnit ?? ""}
                  maxLength={100}
                  placeholder="Contoh: SMK, Unit Produksi, dll."
                />
              </Label>
              <Label className="admin-field">
                <span>Kelas & Jurusan</span>
                <Input
                  name="creatorClass"
                  defaultValue={item?.creatorClass ?? ""}
                  maxLength={60}
                  placeholder="Kelas dan Jurusan (misal: 11RPL)"
                />
              </Label>
              <Label className="admin-field">
                <span>Angkatan</span>
                <Input
                  name="creatorBatch"
                  defaultValue={item?.creatorBatch ?? ""}
                  maxLength={40}
                  placeholder="Contoh: 2028 atau 32"
                />
              </Label>
            </div>
          </div>

          <Label className="admin-field"><span>Tanggal proyek <small>Opsional</small></span><Input name="projectDate" type="date" defaultValue={item?.projectDate ?? ""} /></Label>
          <div className="admin-field"><Label id="karya-status-label">Status publikasi</Label><Select name="status" defaultValue={item?.status ?? "draft"}><SelectTrigger aria-labelledby="karya-status-label"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="draft">Draf</SelectItem><SelectItem value="published">Terbit</SelectItem></SelectContent></Select></div>
          <div className="admin-field karya-image-field">
            <span>Gambar cover {item?.coverImage && <small>· Opsional jika tetap memakai gambar saat ini</small>}</span>
            <label className="karya-image-picker">
              <ImagePlus size={17} />
              <span>{imageFile ? "Ganti gambar" : "Pilih gambar dari perangkat"}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} />
              <small>JPG, PNG, atau WebP · maksimal 20 MB</small>
            </label>
            {preview && <div className="karya-image-preview"><Image src={preview} alt="Pratinjau gambar cover" fill sizes="(max-width: 760px) 100vw, 600px" unoptimized /></div>}
            {imageError && <span className="karya-image-error" role="alert">{imageError}</span>}
          </div>
        </div>
        <div className="karya-editor-actions">
          <span>Karya draf tidak terlihat oleh pengunjung.</span>
          <Button type="submit" disabled={saving}>{saving ? "Menyimpan..." : "Simpan karya"}<Save size={16} /></Button>
        </div>
      </form>
    </section>
  );
}
