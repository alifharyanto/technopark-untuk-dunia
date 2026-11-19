"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Mail, MessageCircle, Send } from "lucide-react";
import { addContactMessage } from "@/lib/api";
import type { ContactMessage } from "@/lib/data";

type ContactMethod = ContactMessage["contactMethod"];

const whatsappRecipient = (process.env.NEXT_PUBLIC_CONTACT_WHATSAPP_NUMBER ?? "62").replace(/\D/g, "");

export default function ContactForm() {
  const [name, setName] = useState("");
  const [contactMethod, setContactMethod] = useState<ContactMethod>("email");
  const [contactValue, setContactValue] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const whatsappText = `Halo Untuk Dunia, saya ${name.trim() || "[Nama]"}. ${message.trim() || "Saya ingin bertanya mengenai layanan."} Kontak balasan: ${contactValue.trim() || "[Email atau nomor WhatsApp]"}`;
  const whatsappUrl = `https://wa.me/${whatsappRecipient.length >= 10 ? whatsappRecipient : ""}?text=${encodeURIComponent(whatsappText)}`;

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
        <span className="kicker">HUBUNGI KAMI</span>
        <h1>Mari terhubung.</h1>
        <p>
          Ada pertanyaan tentang produk atau layanan kami? Kirim pesan, dan tim
          Untuk Dunia akan menghubungi Anda melalui kontak yang dipilih.
        </p>
        <div className="contact-note">
          <MessageCircle size={18} />
          <span>Pesan melalui form akan tersimpan di panel admin.</span>
        </div>
      </div>

      <form className="contact-form panel" onSubmit={submitContact}>
        <div className="panel-heading">
          <div>
            <span className="step-label">KONTAK UNTUK DUNIA</span>
            <h2>Kirim pesan</h2>
          </div>
          <Send size={18} aria-hidden="true" />
        </div>

        <div className="contact-form-fields">
          <label className="form-field">
            <span>Nama lengkap <b>*</b></span>
            <input
              name="name"
              autoComplete="name"
              maxLength={100}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nama Anda"
            />
          </label>

          <fieldset className="contact-method-group">
            <legend>Kontak balasan <b>*</b></legend>
            <div className="contact-method-options">
              <label className={contactMethod === "email" ? "contact-method-option selected" : "contact-method-option"}>
                <input
                  type="radio"
                  name="contactMethod"
                  value="email"
                  checked={contactMethod === "email"}
                  onChange={() => { setContactMethod("email"); setContactValue(""); }}
                />
                <Mail size={16} />
                <span>Email</span>
              </label>
              <label className={contactMethod === "whatsapp" ? "contact-method-option selected" : "contact-method-option"}>
                <input
                  type="radio"
                  name="contactMethod"
                  value="whatsapp"
                  checked={contactMethod === "whatsapp"}
                  onChange={() => { setContactMethod("whatsapp"); setContactValue(""); }}
                />
                <MessageCircle size={16} />
                <span>WhatsApp</span>
              </label>
            </div>
          </fieldset>

          <label className="form-field">
            <span>{contactMethod === "email" ? "Alamat email" : "Nomor WhatsApp"} <b>*</b></span>
            <input
              name="contactValue"
              type={contactMethod === "email" ? "email" : "tel"}
              autoComplete={contactMethod === "email" ? "email" : "tel"}
              maxLength={160}
              required
              value={contactValue}
              onChange={(event) => setContactValue(event.target.value)}
              placeholder={contactMethod === "email" ? "nama@email.com" : "Contoh: 0812 3456 7890"}
            />
          </label>

          <label className="form-field">
            <span>Pesan <b>*</b></span>
            <textarea
              name="message"
              rows={6}
              maxLength={3000}
              required
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Tulis pertanyaan atau pesan Anda..."
            />
          </label>
        </div>

        {error && <div className="form-error" role="alert">{error}</div>}
        {success && <div className="contact-success" role="status">Pesan berhasil dikirim. Tim kami akan segera menghubungi Anda.</div>}

        <div className="contact-form-actions">
          <button type="submit" className="button button-blue" disabled={submitting}>
            {submitting ? "Mengirim..." : "Kirim ke admin"} <Send size={15} />
          </button>
          <a className="button button-outline" href={whatsappUrl} target="_blank" rel="noreferrer">
            Kirim via WhatsApp <ArrowUpRight size={15} />
          </a>
        </div>
        {whatsappRecipient.length < 10 && (
          <p className="contact-whatsapp-note">
            Lengkapi <code>NEXT_PUBLIC_CONTACT_WHATSAPP_NUMBER</code> di <code>.env.local</code> agar WhatsApp langsung menuju nomor bisnis.
          </p>
        )}
      </form>
    </section>
  );
}
