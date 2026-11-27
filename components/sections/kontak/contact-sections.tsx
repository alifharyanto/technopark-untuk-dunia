import Link from "next/link";
import { ArrowRight, Clock3, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { Accordion } from "@/components/ui/accordion";
import { ButtonLink } from "@/components/ui/button-link";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { FaWhatsapp } from "react-icons/fa";

export function ContactHeading({ hasWhatsApp }: { hasWhatsApp: boolean }) {
  return (
    <section className="contact-stitch-heading">
      <div className="contact-stitch-container">
        <nav className="catalog-breadcrumb" aria-label="Breadcrumb"><Link href="/">Beranda</Link><span>/</span><span>Kontak &amp; layanan kunjungan</span></nav>
        <div className="contact-heading-row">
          <div><h1>Hubungi dan kunjungi Untuk Dunia Technopark</h1><p>Konsultasikan pengadaan perangkat, reservasi servis, instalasi jaringan, atau kolaborasi proyek Teaching Factory bersama tim kami.</p></div>
  
        </div>
        {hasWhatsApp && <a className="contact-direct-link" href="/kontak#form-kontak">Kirim pesan melalui formulir <ArrowRight size={15} /></a>}
      </div>
    </section>
  );
}

export function ContactInfoCards({ whatsappUrl }: { whatsappUrl?: string }) {
  return (
    <div className="contact-info-grid">
      <article className="contact-info-card"><span><MapPin size={19} /></span><h2>Lokasi workshop</h2><p>JL. Camat Kanang No.13, Pabuaran, Bojonggede, Kabupaten Bogor.</p><small>Technopark SMK Wira Buana</small></article>
      <article className="contact-info-card"><span><FaWhatsapp size={19} /></span><h2>Telepon &amp; WhatsApp</h2><p>{whatsappUrl ? "Tim dapat dihubungi melalui WhatsApp pada jam operasional." : "Gunakan formulir untuk menyampaikan pertanyaan kepada tim."}</p>{whatsappUrl ? <a href={whatsappUrl} target="_blank" rel="noreferrer">Buka WhatsApp <ArrowRight size={14} /></a> : <small>Formulir kontak tersedia di bawah</small>}</article>
      <article className="contact-info-card"><span><Clock3 size={19} /></span><h2>Jam operasional</h2><p>Senin–Jumat<br />07.30–16.30 WIB</p><small>Sabtu, Minggu, dan hari libur: tutup</small></article>
    </div>
  );
}

export function ContactFaq() {
  return (
    <section className="contact-faq-section">
      <div className="contact-stitch-container">
        <Accordion
          className="contact-faq-list"
          label="Pertanyaan yang sering diajukan"
          defaultOpen="booking"
          items={[
            { value: "booking", title: "Bagaimana alur booking servis?", content: "Isi formulir booking dengan detail perangkat dan kendala. Tim akan menghubungi Anda untuk konfirmasi jadwal dan langkah pemeriksaan." },
            { value: "order", title: "Bagaimana cara memesan produk katalog?", content: "Pilih produk yang tersedia, isi informasi pemesan, lalu simpan kode pesanan untuk ditunjukkan saat pengambilan di workshop." },
            { value: "estimate", title: "Kapan estimasi biaya diberikan?", content: "Tim akan menjelaskan hasil pemeriksaan dan estimasi sebelum pengerjaan dilanjutkan." },
            { value: "partnership", title: "Apakah menerima kerja sama proyek?", content: "Kirim kebutuhan melalui formulir kontak. Tim akan meninjau ruang lingkup dan menghubungi kontak yang dicantumkan." },
          ]}
        />
        <div className="contact-faq-cta"><div><strong>Masih ada pertanyaan?</strong><p>Hubungi tim Untuk Dunia untuk membahas kebutuhan Anda.</p></div><ButtonLink href="/kontak">Hubungi kami <ArrowRight size={15} /></ButtonLink></div>
      </div>
    </section>
  );
}
