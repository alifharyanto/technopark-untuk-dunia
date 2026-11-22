"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, CircleHelp, MapPin, Paperclip, Store, Upload, X } from "lucide-react";
import { Footer, Header } from "@/components/site";
import type { Booking } from "@/lib/data";
import { addBooking } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type VisitMode = Booking["mode"];

async function prepareAttachment(file: File): Promise<string> {
  if (file.type.startsWith("video/")) {
    if (file.size > 800_000) throw new Error(`${file.name}: video harus berukuran maksimal 800 KB.`);
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Video tidak dapat dibaca."));
      reader.onerror = () => reject(new Error("Video tidak dapat dibaca."));
      reader.readAsDataURL(file);
    });
  }
  if (!file.type.startsWith("image/")) throw new Error(`${file.name}: format file tidak didukung.`);
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Gambar tidak dapat dibaca."));
    reader.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("Gambar tidak dapat diproses."));
    element.src = source;
  });
  const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Browser tidak dapat memproses gambar.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.72);
}

export default function BookingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<VisitMode>("workshop");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    if (files.length + attachments.length > 3) {
      setError("Maksimal 3 foto atau video agar data booking tetap ringan.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const prepared = await Promise.all(files.map(prepareAttachment));
      setAttachments((current) => [...current, ...prepared]);
      setFileNames((current) => [...current, ...files.map((file) => file.name)]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Lampiran gagal diproses.");
    } finally {
      setUploading(false);
    }
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const code = `UD-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
    const booking: Omit<Booking, "createdAt" | "status"> = {
      code,
      name: String(formData.get("name") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      problem: String(formData.get("problem") ?? "").trim(),
      mode,
      media: attachments,
    };
    try {
      await addBooking(booking);
      router.push(`/booking/${encodeURIComponent(code)}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Booking gagal disimpan. Kurangi lampiran lalu coba lagi.");
    }
  }

  return (
    <>
      <Header pathname="/booking" />
      <main id="main-content" className="site-main site-container booking-page">
        <div className="breadcrumb"><Link href="/">Beranda</Link><ChevronRight size={14} /><span>Booking service</span></div>
        <div className="booking-layout">
          <aside className="booking-aside">
            <h1>Masalah Anda,<br /><span>kami bantu.</span></h1>
            <p>Ceritakan kendala perangkat Anda. Tim kami akan menghubungi untuk konfirmasi jadwal dan estimasi penanganan.</p>
            <div className="booking-benefits">
              <span><Check size={15} />Konfirmasi jadwal oleh tim</span>
              <span><Check size={15} />Update status dengan kode booking</span>
              <span><Check size={15} />Lampirkan foto atau video kendala</span>
            </div>
            <div className="help-note"><CircleHelp size={17} /><span>Butuh bantuan? <Link href="/kontak"><strong>Hubungi tim Untuk Dunia</strong></Link></span></div>
            <Link href="/katalog" className="back-link"><ArrowLeft size={15} /> Kembali ke katalog</Link>
          </aside>

          <form className="booking-form panel" onSubmit={submitBooking}>
            <div className="panel-heading">
              <div><span className="step-label">LANGKAH 01 / 01</span><h2>Detail permintaan</h2></div>
              <span className="required-note"><i /> Wajib diisi</span>
            </div>
            <fieldset className="mode-selector">
              <legend>Metode service <span>*</span></legend>
              <Tabs
                className="mode-tabs"
                value={mode}
                onValueChange={(value) => {
                  if (value === "workshop" || value === "visit") setMode(value);
                }}
              >
                <TabsList className="mode-options">
                  <TabsTrigger value="workshop" className={`mode-option${mode === "workshop" ? " selected" : ""}`}>
                    <span className="mode-icon"><Store size={18} /></span>
                    <span><strong>Antar ke workshop</strong><small>Anda datang ke tempat kami</small></span>
                    <span className="radio-indicator" />
                  </TabsTrigger>
                  <TabsTrigger value="visit" className={`mode-option${mode === "visit" ? " selected" : ""}`}>
                    <span className="mode-icon"><MapPin size={18} /></span>
                    <span><strong>Teknisi ke lokasi</strong><small>Kami datang ke alamat Anda</small></span>
                    <span className="radio-indicator" />
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </fieldset>

            <div className="form-grid">
              <Label className="form-field full"><span>Nama lengkap <b>*</b></span><Input name="name" required maxLength={100} placeholder="Nama sesuai identitas" /></Label>
              <Label className="form-field"><span>Nomor telepon <b>*</b></span><Input name="phone" type="tel" required maxLength={25} placeholder="Contoh: 0812 3456 7890" /></Label>
              <Label className="form-field"><span>Email {mode === "visit" && <b>*</b>}{mode === "workshop" && <em>Opsional</em>}</span><Input name="email" type="email" required={mode === "visit"} maxLength={160} placeholder="nama@email.com" /></Label>
              <Label className="form-field full"><span>Alamat {mode === "visit" ? "lokasi service" : "Anda"} <b>*</b></span><Textarea name="address" required rows={2} maxLength={400} placeholder="Nama jalan, nomor, kecamatan, kota, dan patokan" /></Label>
              <Label className="form-field full"><span>Jelaskan permasalahan <b>*</b></span><Textarea name="problem" required rows={4} maxLength={1500} placeholder="Ceritakan jenis perangkat, gejala yang terjadi, dan sejak kapan kendala muncul..." /></Label>
              <div className="form-field full">
                <span>Lampiran <em>Opsional • maks. 3 file</em></span>
                <label className="upload-zone">
                  <Input type="file" accept="image/*,video/*" multiple onChange={handleFiles} />
                  <span className="upload-icon"><Upload size={19} /></span>
                  <span><strong>{uploading ? "Memproses lampiran..." : "Pilih foto atau video"}</strong><small>Foto dikompres otomatis • video maks. 800 KB</small></span>
                  <Paperclip size={17} />
                </label>
                {fileNames.map((name, index) => (
                  <div className="file-chip" key={`${name}-${index}`}><Paperclip size={13} /><span>{name}</span><Button variant="ghost" size="icon-sm" type="button" aria-label={`Hapus ${name}`} onClick={() => { setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index)); setFileNames((current) => current.filter((_, itemIndex) => itemIndex !== index)); }}><X size={14} /></Button></div>
                ))}
              </div>
            </div>
            {error && <Alert variant="destructive" className="form-error"><AlertDescription>{error}</AlertDescription></Alert>}
            <div className="form-submit">
              <span>Dengan melanjutkan, data Anda dikirim untuk<br />keperluan layanan Untuk Dunia.</span>
              <Button type="submit" className="button button-blue" disabled={uploading}>Booking sekarang <ArrowRight size={16} /></Button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
