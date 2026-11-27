import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, Camera, Code2, Factory, Handshake, MonitorCog, Music2, Network, ShieldCheck, Users, Video, Wallet, Wrench } from "lucide-react";
import { SectionHeader } from "@/components/site";
import { ButtonLink } from "@/components/ui/button-link";
import { aboutMetrics } from "@/lib/mock/public-site";

const heroImage = "/assets/internal/root/program-tefa-siswa-i-smkwb2-img1.jpeg";

const pillars = [
  { icon: Factory, title: "Teaching Factory terpadu", text: "Ruang belajar menjadi tempat siswa menangani pekerjaan nyata bersama guru pembimbing." },
  { icon: MonitorCog, title: "Katalog hardware IT", text: "Perangkat dan komponen untuk kebutuhan komputer, jaringan, serta praktikum." },
  { icon: Wrench, title: "Servis dan maintenance", text: "Pemeriksaan dan perbaikan perangkat dengan estimasi sebelum pengerjaan." },
  { icon: Code2, title: "RPL Software Studio", text: "Pengembangan aplikasi web dan sistem sesuai kebutuhan mitra." },
  { icon: Wallet, title: "Inkubasi usaha siswa", text: "Proyek layanan menjadi ruang belajar kewirausahaan dan tanggung jawab kerja." },
];

const qualitySteps = [
  { number: "01", title: "Quality control", text: "Perangkat diperiksa dan hasil pemeriksaan disampaikan sebelum pekerjaan dimulai." },
  { number: "02", title: "Transparansi biaya", text: "Estimasi komponen dan jasa dikomunikasikan untuk mendapat persetujuan pelanggan." },
  { number: "03", title: "SLA dan garansi", text: "Waktu pengerjaan dan ketentuan garansi dijelaskan sesuai jenis layanan." },
  { number: "04", title: "Dokumentasi karya", text: "Proyek terpilih dicatat sebagai portofolio pembelajaran siswa." },
];

const divisions = [
  { label: "DIVISI 01", icon: Wrench, title: "Servis & Hardware Lab", text: "Pemeriksaan, perawatan, dan perbaikan perangkat komputasi." },
  { label: "DIVISI 02", icon: Network, title: "Infrastruktur Jaringan", text: "Pemasangan dan pemeliharaan jaringan komputer serta perangkat pendukung." },
  { label: "DIVISI 03", icon: Code2, title: "Software Engineering", text: "Pengembangan website, aplikasi, dan sistem informasi." },
  { label: "DIVISI 04", icon: Users, title: "Hubungan Klien", text: "Menerima kebutuhan pelanggan dan membantu koordinasi layanan." },
  { label: "DIVISI 05", icon: Building2, title: "Logistik & QC", text: "Mendukung pencatatan barang, persiapan, dan pemeriksaan akhir." },
];

const partners = ["MikroTik", "Axioo", "Telkom Akses", "BNSP RI", "APJII", "Dahua & Hikvision"];

const testimonials = [
  { quote: "Laptop mati total setelah kena teh, di tempat lain disuruh ganti mainboard 4 juta. Di sini dicek transparan, cuma jalur kapasitor power yang rusak. Selesai 2 hari dan sangat terjangkau.", author: "Fajar Nugraha", role: "Mahasiswa Teknik Informatika, Bojonggede" },
  { quote: "Upgrade SSD NVMe dan RAM untuk 6 unit laptop guru sekolah. Pengerjaannya rapi, penjelasannya mudah dipahami, dan ada faktur resmi tertulis.", author: "Siti Rahmawati, S.Pd.", role: "Guru & Koordinator Lab, Cibinong" },
  { quote: "Rakit PC editing video dengan budget hemat. Teknisi memberi saran jujur mana part yang krusial dan mana yang bisa dihemat tanpa memangkas performa.", author: "Dimas Wicaksono", role: "Freelance Video Editor, Bogor" },
];

const socials = [
  { name: "YouTube", handle: "@UntukDuniaID", description: "Video edukasi hardware dan dokumentasi service.", href: "https://www.youtube.com/@UntukDuniaID", Icon: Video },
  { name: "Instagram", handle: "@untukdunia", description: "Dokumentasi pengerjaan harian dan kabar workshop.", href: "https://www.instagram.com/untukdunia", Icon: Camera },
  { name: "TikTok", handle: "@untukdunia.tech", description: "Tips praktis dan solusi kendala laptop.", href: "https://www.tiktok.com/@untukdunia.tech", Icon: Music2 },
];

export function AboutHero() {
  return (
    <>
      <div className="about-utility-bar">
        <nav aria-label="Breadcrumb"><Link href="/">Technopark</Link><span>/</span><span>Profil Technopark &amp; Teaching Factory</span></nav>
      </div>
      <section className="about-stitch-hero">
        <div className="about-stitch-copy">
          <h1>Menghubungkan ruang kelas vokasi dengan dinamika industri nyata</h1>
          <p>Berdiri sebagai wadah Teaching Factory dan unit produksi di SMKS Wira Buana 2 Bogor. Siswa menerapkan kompetensi TKJ dan RPL dalam pengerjaan perangkat, jaringan, serta sistem perangkat lunak dengan bimbingan guru.</p>
          <div className="about-metrics-grid">
            {aboutMetrics.map((metric) => <div className="about-metric" key={metric.label}><strong>{metric.value}</strong><span>{metric.label}</span></div>)}
          </div>
        </div>
        <div className="about-stitch-visual">
          <Image src={heroImage} alt="Siswa dan instruktur bekerja di laboratorium teknologi" fill priority sizes="(max-width: 760px) 100vw, 42vw" />
          <div className="about-image-caption"><strong>Belajar melalui proses produksi</strong><p>Siswa mengerjakan proyek dengan pendampingan guru.</p></div>
          <div className="about-floating-badge"><ShieldCheck size={19} /><span><strong>Pendampingan mutu</strong><small>Proses terarah dan terdokumentasi</small></span></div>
        </div>
      </section>
    </>
  );
}

export function AboutPillars() {
  return (
    <section className="about-stitch-section about-pillars-section">
      <div className="about-stitch-container">
        <SectionHeader title="Pilar dan fungsi strategis unit produksi" description="Penyelarasan praktik vokasi, layanan profesional, dan pembelajaran kewirausahaan siswa." />
        <div className="about-pillars-grid">
          {pillars.map(({ icon: Icon, title, text }, index) => (
            <article className={index === 0 ? "about-pillar-card featured" : "about-pillar-card"} key={title}>
              <div className="about-pillar-icon"><Icon size={23} strokeWidth={1.75} /></div>
              <span className="about-pillar-number">Pilar {String(index + 1).padStart(2, "0")}</span>
              <h3>{title}</h3><p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutStandards() {
  return (
    <section className="about-stitch-section">
      <div className="about-stitch-container">
        <SectionHeader title="Prinsip kerja dan standar kualitas" description="Setiap layanan mengutamakan komunikasi terbuka, pemeriksaan, dan persetujuan pelanggan." />
        <div className="about-quality-grid">
          {qualitySteps.map((step) => <article className="about-quality-card" key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}
        </div>
      </div>
    </section>
  );
}

export function AboutDivisions() {
  return (
    <section className="about-stitch-section about-pillars-section">
      <div className="about-stitch-container">
        <SectionHeader title="Dikelola talenta muda berbakat" description="Siswa berkolaborasi dalam divisi kerja dengan pendampingan mentor dan instruktur." />
        <div className="about-divisions-grid">
          {divisions.map(({ label, icon: Icon, title, text }) => <article className="about-division-card" key={label}><div><span>{label}</span><Icon size={20} aria-hidden="true" /></div><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </div>
    </section>
  );
}

export function AboutPartners() {
  return (
    <section className="about-partners-section">
      <div className="about-stitch-container">
        <SectionHeader title="Bermitra dengan dunia usaha dan dunia industri" description="Kolaborasi mendukung penyelarasan pembelajaran vokasi dan kebutuhan kerja." />
        <div className="about-partners-grid">{partners.map((partner) => <div className="about-partner" key={partner}><Handshake size={20} aria-hidden="true" /><strong>{partner}</strong><span>Mitra pembelajaran</span></div>)}</div>
      </div>
    </section>
  );
}

export function AboutTestimonialsAndSocials() {
  return (
    <>
      <section className="about-stitch-section">
        <div className="about-stitch-container">
          <SectionHeader id="testimonials-title" title="Apa kata mereka?" description="Pengalaman pelanggan setelah perangkat ditangani di workshop." />
          <div className="testimonials-grid">{testimonials.map((item) => <article className="testimonial-card" key={item.author}><blockquote>“{item.quote}”</blockquote><strong>{item.author}</strong><span>{item.role}</span></article>)}</div>
        </div>
      </section>
      <section className="about-stitch-section about-pillars-section">
        <div className="about-stitch-container">
          <SectionHeader id="social-title" title="Media sosial" description="Tips perawatan perangkat, dokumentasi perbaikan, dan kabar dari workshop." />
          <div className="social-grid">{socials.map(({ name, handle, description, href, Icon }) => <Link className="social-card" href={href} target="_blank" rel="noreferrer" key={name}><Icon size={20} strokeWidth={1.75} aria-hidden="true" /><div><strong>{name} / {handle}</strong><p>{description}</p><span>Lihat kanal <ArrowRight size={14} /></span></div></Link>)}</div>
        </div>
      </section>
    </>
  );
}

export function AboutCallToAction() {
  return (
    <section className="about-stitch-cta-section">
      <div className="about-stitch-container">
        <div className="about-stitch-cta"><h2>Ingin berkolaborasi atau menggunakan layanan Technopark?</h2><p>Diskusikan kebutuhan perangkat, jaringan, atau pengembangan sistem bersama tim Teaching Factory.</p><div><ButtonLink href="/kontak">Kontak kami. <ArrowRight size={16} /></ButtonLink></div></div>
      </div>
    </section>
  );
}
