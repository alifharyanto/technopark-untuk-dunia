"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Mail, MessageCircle, Send } from "lucide-react";
import { addContactMessage } from "@/lib/api";
import type { ContactMessage } from "@/lib/data";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";

type ContactMethod = ContactMessage["contactMethod"];

export default function ContactForm({ whatsappUrl }: { whatsappUrl?: string }) {
  const [name, setName] = useState("");
  const [contactMethod, setContactMethod] = useState<ContactMethod>("email");
  const [contactValue, setContactValue] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const whatsappText = `Halo Untuk Dunia, saya ${name.trim() || "[Nama]"}. ${message.trim() || "Saya ingin bertanya mengenai layanan."} Kontak balasan: ${contactValue.trim() || "[Email atau nomor WhatsApp]"}`;
  const directWhatsappUrl = whatsappUrl
    ? `${whatsappUrl}?text=${encodeURIComponent(whatsappText)}`
    : undefined;

  async function submitContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess(false);
    setSubmitting(true);

    try {
      await addContactMessage({
        name: name.trim(),
        contactMethod,
        contactValue: contactValue.trim(),
        message: message.trim(),
      });
      setName("");
      setContactValue("");
      setMessage("");
      setSuccess(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pesan gagal dikirim. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="contact-layout">
      <div className="contact-intro">
        <h1>Mari terhubung.</h1>
        <p>Ada pertanyaan tentang produk atau layanan kami? Kirim pesan, dan tim Untuk Dunia akan menghubungi Anda melalui kontak yang dipilih.</p>
        <div className="contact-note">
          <MessageCircle size={18} aria-hidden="true" />
          <span>Pesan melalui form akan tersimpan di panel admin.</span>
        </div>
      </div>

      <form className="contact-form" onSubmit={submitContact}>
        <div className="panel-heading">
          <div><span className="step-label">Kontak Untuk Dunia</span><h2>Kirim pesan</h2></div>
          <Send size={18} aria-hidden="true" />
        </div>

        <div className="contact-form-fields">
          <Label className="form-field">
            <span>Nama lengkap <b>*</b></span>
            <Input name="name" autoComplete="name" maxLength={100} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Nama Anda" />
          </Label>

          <fieldset className="contact-method-group">
            <legend>Kontak balasan <b>*</b></legend>
            <Tabs
              className="contact-method-tabs"
              value={contactMethod}
              onValueChange={(value) => {
                if (value === "email" || value === "whatsapp") {
                  setContactMethod(value);
                  setContactValue("");
                }
              }}
            >
              <TabsList className="contact-method-options" aria-label="Pilih cara dihubungi">
                <TabsTrigger value="email" className={`contact-method-option${contactMethod === "email" ? " selected" : ""}`}>
                  <Mail size={16} aria-hidden="true" /><span>Email</span>
                </TabsTrigger>
                <TabsTrigger value="whatsapp" className={`contact-method-option${contactMethod === "whatsapp" ? " selected" : ""}`}>
                  <MessageCircle size={16} aria-hidden="true" /><span>WhatsApp</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </fieldset>

          <Label className="form-field">
            <span>{contactMethod === "email" ? "Alamat email" : "Nomor WhatsApp"} <b>*</b></span>
            <Input
              name="contactValue"
              type={contactMethod === "email" ? "email" : "tel"}
              autoComplete={contactMethod === "email" ? "email" : "tel"}
              maxLength={160}
              required
              value={contactValue}
              onChange={(event) => setContactValue(event.target.value)}
              placeholder={contactMethod === "email" ? "nama@email.com" : "Contoh: 0812 3456 7890"}
            />
          </Label>

          <Label className="form-field">
            <span>Pesan <b>*</b></span>
            <Textarea name="message" rows={6} maxLength={3000} required value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tulis pertanyaan atau pesan Anda..." />
          </Label>
        </div>

        {error && <Alert variant="destructive" className="form-error" role="alert"><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert className="contact-success" role="status"><AlertDescription>Pesan berhasil dikirim. Tim kami akan segera menghubungi Anda.</AlertDescription></Alert>}

        <div className="contact-form-actions">
          <Button type="submit" className="button button-blue" disabled={submitting}>
            {submitting ? "Mengirim..." : "Kirim ke admin"} <Send size={15} />
          </Button>
          {directWhatsappUrl && (
            <a className={cn(buttonVariants({ variant: "outline", size: "lg" }), "button button-outline")} href={directWhatsappUrl} target="_blank" rel="noreferrer">
              Kirim via WhatsApp <ArrowUpRight size={15} />
            </a>
          )}
        </div>
      </form>
    </section>
  );
}
