import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Footer, Header } from "@/components/site";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description: "Kenali Untuk Dunia, Technopark SMK Wira Buana 2 Bojonggede.",
};

const socials = [
  {
    name: "YouTube",
    handle: "@UntukDuniaID",
    desc: "Video edukasi hardware & dokumentasi service.",
    href: "https://www.youtube.com/@UntukDuniaID",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    handle: "@untukdunia",
    desc: "Dokumentasi pengerjaan harian & kabar workshop.",
    href: "https://www.instagram.com/untukdunia",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
      </svg>
    ),
  },
  {
    name: "TikTok",
    handle: "@untukdunia.tech",
    desc: "Tips praktis 60 detik & solusi kendala laptop.",
    href: "https://www.tiktok.com/@untukdunia.tech",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1.01-.02 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
      </svg>
    ),
  },
  {
    name: "X (Twitter)",
    handle: "@UntukDunia",
    desc: "Update ringkas seputar teknologi & diskusi.",
    href: "https://x.com/UntukDunia",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
];

// Masukkan link Reels Instagram di sini untuk embed otomatis
const reels: string[] = [
  "https://www.instagram.com/reel/C41j_uuv32x/",
  "https://www.instagram.com/reel/C3Yl_99pQrZ/",
];

function getReelEmbed(url: string) {
  const match = url.match(/instagram\.com\/(?:reel|p|tv)\/([^/?#]+)/i);
  return match ? `https://www.instagram.com/reel/${match[1]}/embed` : "";
}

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

export default function AboutPage() {
  return (
    <>
      <Header />
      <main className="main-content">
        {/* HERO TENTANG */}
        <section className="about-intro">
          <span className="kicker">Tentang Untuk Dunia</span>
          <h1>
            Teknologi terasa lebih baik saat ada yang peduli.
          </h1>
          <p className="lead">
            Untuk Dunia adalah Technopark SMK Wira Buana 2 Bojonggede. Kami mempertemukan keahlian teknis dengan keterbukaan dan proses yang mudah dipahami.
          </p>
        </section>

        {/* CERITA & PRINSIP */}
        <section className="about-split">
          <div className="split-left">
            <span className="kicker">Kenapa Kami Ada</span>
            <h2>Urusan teknologi seharusnya tidak menambah kebingungan.</h2>
          </div>
          <div className="split-right">
            <p>
              Perangkat yang rusak bisa mengganggu pekerjaan dan aktivitas harian. Memperbaikinya seharusnya tidak perlu membuat orang khawatir dibohongi atau kaget dengan biaya yang tidak masuk akal.
            </p>
            <p>
              Kami memeriksa perangkat di depan pelanggan, menjelaskan opsi secara terbuka, dan membiarkan Anda memutuskan langkah yang paling sesuai.
            </p>
          </div>
        </section>

        {/* 3 PRINSIP */}
        <section className="pillars">
          <div className="pillar">
            <span className="pillar-num">01</span>
            <h3>Jelas Sejak Awal</h3>
            <p>Biaya dan estimasi waktu dibicarakan secara terbuka sebelum pengerjaan dimulai.</p>
          </div>
          <div className="pillar">
            <span className="pillar-num">02</span>
            <h3>Standar Lab Teliti</h3>
            <p>Setiap laptop dan komputer ditangani menggunakan peralatan ukur presisi.</p>
          </div>
          <div className="pillar">
            <span className="pillar-num">03</span>
            <h3>Manusia Tetap Utama</h3>
            <p>Kami mendengarkan kendala Anda sebelum menyarankan solusi.</p>
          </div>
        </section>

        {/* MEDIA SOSIAL */}
        <section className="social-section" id="sosial-media">
          <div className="section-head">
            <div>
              <span className="kicker">Kanal Resmi</span>
              <h2>Media Sosial</h2>
            </div>
            <p className="head-desc">
              Tips perawatan perangkat, dokumentasi perbaikan, dan kabar dari workshop.
            </p>
          </div>

          <div className="social-list">
            {socials.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                className="social-item"
              >
                <div className="social-left">
                  <span className="social-icon">{s.icon}</span>
                  <div>
                    <strong>{s.name}</strong>
                    <span className="social-handle">{s.handle}</span>
                    <p>{s.desc}</p>
                  </div>
                </div>
                <ArrowUpRight size={16} className="social-arrow" />
              </a>
            ))}
          </div>
        </section>

        {/* INSTAGRAM REELS EMBED */}
        <section className="reels-section">
          <div className="section-head">
            <div>
              <span className="kicker">Dokumentasi</span>
              <h2>Instagram Reels</h2>
            </div>
            <a
              href="https://www.instagram.com/untukdunia"
              target="_blank"
              rel="noreferrer"
              className="see-all"
            >
              <span>@untukdunia di Instagram</span>
              <ArrowUpRight size={14} />
            </a>
          </div>

          <div className="reels-row">
            {reels.map((url, i) => {
              const src = getReelEmbed(url);
              return (
                <div key={i} className="reel-box">
                  <iframe
                    src={src}
                    title={`Instagram Reel ${i + 1}`}
                    className="reel-frame"
                    loading="lazy"
                    allow="clipboard-write; encrypted-media; picture-in-picture; web-share"
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* TESTIMONI */}
        <section className="testi-section">
          <div className="section-head">
            <div>
              <span className="kicker">Ulasan</span>
              <h2>Cerita Pelanggan</h2>
            </div>
          </div>

          <div className="testi-list">
            {testimonials.map((t, idx) => (
              <div key={idx} className="testi-item">
                <p className="testi-quote">“{t.quote}”</p>
                <div className="testi-meta">
                  <strong>{t.author}</strong>
                  <span>{t.role}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="simple-callout">
          <h2>Ada kendala pada perangkat Anda?</h2>
          <p>Konsultasikan langsung dengan teknisi Technopark kami.</p>
          <Link href="/booking" className="btn btn-primary">
            <span>Booking Service Sekarang</span>
            <ArrowUpRight size={16} />
          </Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
