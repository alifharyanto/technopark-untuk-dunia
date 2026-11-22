import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, AtSign, Camera, Music2, Video } from "lucide-react";
import { Footer, Header, SectionHeader } from "@/components/site";
import { Container } from "@/components/public-ui";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description: "Kenali Untuk Dunia, Technopark SMK Wira Buana 2 Bojonggede.",
};

const testimonials = [
  {
    quote: "Laptop mati total setelah kena teh, di tempat lain disuruh ganti mainboard 4 juta. Di sini dicek transparan, cuma jalur kapasitor power yang rusak. Selesai 2 hari dan sangat terjangkau.",
    author: "Fajar Nugraha",
    role: "Mahasiswa Teknik Informatika, Bojonggede",
  },
  {
    quote: "Upgrade SSD NVMe dan RAM untuk 6 unit laptop guru sekolah. Pengerjaannya rapi, penjelasannya mudah dipahami, dan ada faktur resmi tertulis.",
    author: "Siti Rahmawati, S.Pd.",
    role: "Guru & Koordinator Lab, Cibinong",
  },
  {
    quote: "Rakit PC editing video dengan budget hemat. Teknisi memberi saran jujur mana part yang krusial dan mana yang bisa dihemat tanpa memangkas performa.",
    author: "Dimas Wicaksono",
    role: "Freelance Video Editor, Bogor",
  },
];

const socials = [
  { name: "YouTube", handle: "@UntukDuniaID", description: "Video edukasi hardware & dokumentasi service.", href: "https://www.youtube.com/@UntukDuniaID", Icon: Video },
  { name: "Instagram", handle: "@untukdunia", description: "Dokumentasi pengerjaan harian & kabar workshop.", href: "https://www.instagram.com/untukdunia", Icon: Camera },
  { name: "TikTok", handle: "@untukdunia.tech", description: "Tips praktis 60 detik & solusi kendala laptop.", href: "https://www.tiktok.com/@untukdunia.tech", Icon: Music2 },
  { name: "X", handle: "@UntukDunia", description: "Update ringkas seputar teknologi & diskusi.", href: "https://x.com/UntukDunia", Icon: AtSign },
];

export default function AboutPage() {
  return (
    <>
      <Header pathname="/tentang" />
      <main id="main-content" className="site-main">
        <Container>
          <section className="about-hero">
            <h1>Teknologi terasa lebih baik saat ada yang peduli.</h1>
            <p>Untuk Dunia adalah Technopark SMK Wira Buana 2 Bojonggede. Kami mempertemukan keahlian teknis dengan keterbukaan dan proses yang mudah dipahami.</p>
            <div className="site-inline-actions">
              <ButtonLink href="/kontak">Hubungi kami <ArrowRight size={16} /></ButtonLink>
              <ButtonLink href="/karya" variant="outline">Lihat karya</ButtonLink>
            </div>
          </section>

          <section className="about-story">
            <div>
              <h2>Urusan teknologi seharusnya tidak menambah kebingungan.</h2>
            </div>
            <div className="about-story-copy">
              <p>Perangkat yang rusak bisa mengganggu pekerjaan dan aktivitas harian. Memperbaikinya seharusnya tidak perlu membuat orang khawatir dibohongi atau kaget dengan biaya yang tidak masuk akal.</p>
              <p>Kami memeriksa perangkat di depan pelanggan, menjelaskan opsi secara terbuka, dan membiarkan Anda memutuskan langkah yang paling sesuai.</p>
            </div>
          </section>

          <section className="site-section" aria-labelledby="testimonials-title">
            <SectionHeader id="testimonials-title" title="Apa kata mereka?" description="Pengalaman pelanggan setelah perangkat ditangani di workshop." />
            <div className="testimonials-grid">
              {testimonials.map((testimonial) => (
                <article className="testimonial-card" key={testimonial.author}>
                  <blockquote>“{testimonial.quote}”</blockquote>
                  <strong>{testimonial.author}</strong>
                  <span>{testimonial.role}</span>
                </article>
              ))}
            </div>
          </section>

          <section className="site-section" aria-labelledby="social-title">
            <SectionHeader id="social-title" title="Media sosial" description="Tips perawatan perangkat, dokumentasi perbaikan, dan kabar dari workshop." />
            <div className="social-grid">
              {socials.map(({ name, handle, description, href, Icon }) => (
                <Link className="social-card" href={href} target="_blank" rel="noreferrer" key={name}>
                  <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                  <div>
                    <strong>{name} / {handle}</strong>
                    <p>{description}</p>
                    <span>Lihat kanal <ArrowRight size={14} /></span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="about-endnote">
            <div className="site-cta">
              <div><h2>Butuh bantuan untuk perangkat?</h2><p>Ceritakan kendalanya. Tim kami akan menjelaskan langkah dan perkiraan penanganannya.</p></div>
              <ButtonLink href="/booking">Booking Service <ArrowRight size={16} /></ButtonLink>
            </div>
          </section>
        </Container>
      </main>
      <Footer />
    </>
  );
}
