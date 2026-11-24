"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Paperclip, Printer, Upload, X } from "lucide-react";
import { Header, Footer } from "@/components/site";
import { addPrintingBooking, uploadPrintingFiles } from "@/lib/api";
import { formatRupiah } from "@/lib/data";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function PrintingBookingPage() {
  const router = useRouter();
  const [sheets, setSheets] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const sheetCount = Number(sheets);
  const total = useMemo(() => Number.isSafeInteger(sheetCount) && sheetCount > 0 ? sheetCount * 2000 : 0, [sheetCount]);

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");
    const allowed = [".jpg", ".jpeg", ".png", ".pdf", ".docx", ".xlsx"];
    const invalid = selected.find((file) => !allowed.includes(file.name.slice(file.name.lastIndexOf(".")).toLowerCase()));
    if (invalid) {
      setError(`${invalid.name}: format file harus JPG, JPEG, PNG, PDF, DOCX, atau XLSX.`);
      return;
    }
    setFiles((current) => [...current, ...selected]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!files.length) {
      setError("Pilih minimal satu file yang ingin dicetak.");
      return;
    }
    if (!Number.isSafeInteger(sheetCount) || sheetCount < 1 || sheetCount > 99999) {
      setError("Jumlah lembar harus berupa angka antara 1 sampai 99.999.");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData(event.currentTarget);
      const uploaded = await uploadPrintingFiles(files);
      const booking = await addPrintingBooking({
        name: String(form.get("name") ?? "").trim(),
        className: String(form.get("className") ?? "").trim(),
        major: String(form.get("major") ?? "").trim(),
        whatsapp: String(form.get("whatsapp") ?? "").trim(),
        printDescription: String(form.get("printDescription") ?? "").trim(),
        printSheets: sheetCount,
        files: uploaded.files.map((file) => file.url),
      });
      router.push(`/print/detail/booking/${encodeURIComponent(booking.code)}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Booking printing gagal dibuat.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <Header pathname="/print" />
      <main id="main-content" className="site-main site-container booking-page">
        <div className="breadcrumb"><Link href="/">Beranda</Link><ArrowRight size={14} /><Link href="/katalog">Layanan</Link><ArrowRight size={14} /><span>Printing</span></div>
        <div className="booking-layout">
          <aside className="booking-aside">
            <h1>Printing mudah,<br /><span>cukup unggah.</span></h1>
            <p>Kirim dokumen atau gambar Anda, lalu ambil hasil print sesuai jumlah lembar yang dibutuhkan.</p>
            <div className="booking-benefits">
              <span><Printer size={15} />Format JPG, JPEG, PNG, PDF, DOCX, XLSX</span>
              <span><Paperclip size={15} />Tanpa batas ukuran yang ditentukan form</span>
              <span><Printer size={15} />Harga Rp2.000 per lembar</span>
            </div>
            <Link href="/katalog" className="back-link"><ArrowLeft size={15} /> Kembali ke katalog</Link>
          </aside>
          <form className="booking-form panel" onSubmit={submit}>
            <div className="panel-heading"><div><span className="step-label">PRINTING / 01</span><h2>Data printing</h2></div><span className="required-note"><i /> Wajib diisi</span></div>
            <div className="form-grid">
              <Label className="form-field full"><span>Nama lengkap <b>*</b></span><Input name="name" required maxLength={100} placeholder="Nama lengkap pelanggan" /></Label>
              <Label className="form-field"><span>Kelas <b>*</b></span><Input name="className" required maxLength={100} placeholder="Contoh: X PPLG 1" /></Label>
              <Label className="form-field"><span>Jurusan <b>*</b></span><Input name="major" required maxLength={100} placeholder="Contoh: Rekayasa Perangkat Lunak" /></Label>
              <Label className="form-field full"><span>Nomor WhatsApp <b>*</b></span><Input name="whatsapp" type="tel" required maxLength={25} placeholder="Contoh: 0812 3456 7890" /></Label>
              <Label className="form-field full"><span>Deskripsi tambahan <em>Opsional</em></span><Textarea name="printDescription" rows={3} maxLength={1500} placeholder="Contoh: print berwarna, bolak-balik, atau instruksi tambahan" /></Label>
              <Label className="form-field full">
                <span>Jumlah lembar printing <b>*</b></span>
                <Input name="printSheets" type="number" required min={1} max={99999} step={1} value={sheets} onChange={(event) => setSheets(event.target.value)} placeholder="Jumlah printing berapa lembar?" />
              </Label>
              <div className="form-field full">
                <span>File yang ingin dicetak <b>*</b></span>
                <label className="upload-zone">
                  <Input type="file" accept=".jpg,.jpeg,.png,.pdf,.docx,.xlsx" multiple onChange={handleFiles} />
                  <span className="upload-icon"><Upload size={19} /></span>
                  <span><strong>Pilih file printing</strong><small>JPG, JPEG, PNG, PDF, DOCX, atau XLSX</small></span>
                  <Paperclip size={17} />
                </label>
                {files.map((file, index) => <div className="file-chip" key={`${file.name}-${index}`}><Paperclip size={13} /><span>{file.name}</span><Button variant="ghost" size="icon-sm" type="button" aria-label={`Hapus ${file.name}`} onClick={() => setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}><X size={14} /></Button></div>)}
              </div>
            </div>
            <div className="printing-total"><span>Catatan: <b>1 lembar Rp2.000</b></span><strong>{formatRupiah(total)}</strong></div>
            {error && <Alert variant="destructive" className="form-error"><AlertDescription>{error}</AlertDescription></Alert>}
            <div className="form-submit">
              <span>Booking printing akan dibuat dengan kode unik<br />dan dapat diperiksa melalui QR.</span>
              <Button type="submit" className="button button-blue" disabled={uploading}>{uploading ? "Mengirim..." : "Booking sekarang"} <ArrowRight size={16} /></Button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
