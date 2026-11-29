"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, CircleHelp, MapPin, Store } from "lucide-react";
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

export default function BookingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<VisitMode>("workshop");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const code = `UD-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
    const booking: Omit<Booking, "createdAt" | "status"> = {
      code,
      name: String(formData.get("name") ?? "").trim(),
      phone: "",
      email: String(formData.get("email") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      problem: String(formData.get("problem") ?? "").trim(),
      mode,
      media: [],
    };
    try {
      const created = await addBooking(booking);
      if (created.waUrl) {
        window.location.href = created.waUrl;
      } else {
        router.push(`/booking/${encodeURIComponent(code)}`);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Booking gagal disimpan. Coba beberapa saat lagi.");
    } finally {
      setSubmitting(false);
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
              <span><Check size={15} />Estimasi biaya sebelum pengerjaan</span>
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
              <Label className="form-field full"><span>Email {mode === "visit" && <b>*</b>}{mode === "workshop" && <em>Opsional</em>}</span><Input name="email" type="email" required={mode === "visit"} maxLength={160} placeholder="nama@email.com" /></Label>
              <Label className="form-field full"><span>Alamat {mode === "visit" ? "lokasi service" : "Anda"} <b>*</b></span><Textarea name="address" required rows={2} maxLength={400} placeholder="Nama jalan, nomor, kecamatan, kota, dan patokan" /></Label>
              <Label className="form-field full"><span>Jelaskan permasalahan <b>*</b></span><Textarea name="problem" required rows={4} maxLength={1500} placeholder="Ceritakan jenis perangkat, gejala yang terjadi, dan sejak kapan kendala muncul..." /></Label>
            </div>
            {error && <Alert variant="destructive" className="form-error"><AlertDescription>{error}</AlertDescription></Alert>}
            <div className="form-submit">
              <span>Dengan melanjutkan, data Anda dikirim untuk<br />keperluan layanan Untuk Dunia.</span>
              <Button type="submit" className="button button-blue" disabled={submitting}>{submitting ? "Memproses..." : "Booking sekarang"} <ArrowRight size={16} /></Button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
