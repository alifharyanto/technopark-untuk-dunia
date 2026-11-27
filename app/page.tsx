import Link from "next/link";
import { ArrowRight, BadgeCheck, Box, Code2, MonitorCog, Network, Printer, Wrench } from "lucide-react";
import { Footer, Header, SectionHeader } from "@/components/site";
import { FeaturedCatalog } from "@/components/featured-catalog";
import { Container, EmptyState, MapCard, WorkCard } from "@/components/public-ui";
import { BookingSteps } from "@/components/sections/beranda/booking-steps";
import { BenefitsTabs } from "@/components/sections/beranda/benefits-tabs";
import { VideoHero } from "@/components/sections/beranda/video-hero";
import { ButtonLink } from "@/components/ui/button-link";
import { getPublishedKarya } from "@/lib/karya-cache";
import { homeImpactMetrics, homeTrustMetrics } from "@/lib/mock/public-site";

const services = [
  { icon: MonitorCog, label: "Ready Stock & Rakitan", title: "Katalog Produk & Hardware IT", description: "Perangkat rakitan untuk kebutuhan sekolah, kantor, workstation, dan praktikum.", detail: "Perangkat terkurasi", href: "/katalog", size: "large" },
  { icon: Wrench, label: "SLA 24–48 Jam", title: "Servis Laptop & Komputer", description: "Perawatan dan perbaikan perangkat dengan estimasi sebelum pengerjaan.", detail: "Diagnosa awal", href: "/booking", size: "large" },
  { icon: Network, label: "Security & Network", title: "Instalasi CCTV & Jaringan", description: "Pemasangan perangkat pengawasan dan konektivitas untuk rumah, sekolah, dan usaha.", detail: "Layanan teknisi", href: "/kontak", size: "small" },
  { icon: Printer, label: "Fabrikasi", title: "Printing & Fabrikasi", description: "Layanan produksi sesuai kebutuhan dan spesifikasi pelanggan.", detail: "Ajukan kebutuhan", href: "/katalog", size: "small" },
  { icon: Code2, label: "Jurusan RPL", title: "Pengembangan Software", description: "Pembuatan website dan aplikasi dengan pendampingan instruktur.", detail: "Konsultasi proyek", href: "/kontak", size: "small" },
];

export default async function Home() {
  const works = await getPublishedKarya();

  return (
    <>
      <Header pathname="/" />
      <main id="main-content" className="site-main">
        <section className="home-hero-wrap">
          <Container>
            <VideoHero />
            <div className="home-trust-grid">
              {homeTrustMetrics.map((metric, index) => (
                <article className="home-trust-item" key={metric.label}>
                  <span className="home-trust-icon"><BadgeCheck size={21} aria-hidden="true" /></span>
                  <div>
                    <div className="home-trust-title"><strong>{metric.value}</strong>{index === 0 && <span>{metric.label}</span>}</div>
                    {index !== 0 && <strong className="home-trust-label">{metric.label}</strong>}
                    <p>{metric.detail}</p>
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </section>
        <section className="home-services-section" aria-labelledby="home-services-title">
          <Container>
            <SectionHeader id="home-services-title" eyebrow="Unit Produksi Vokasi" title="Layanan Unggulan Teaching Factory" description="Keahlian TKJ dan RPL diterapkan dalam layanan teknologi untuk kebutuhan nyata." />
            <div className="home-services-grid">
              {services.map(({ icon: Icon, label, title, description, detail, href, size }) => (
                <article className={`home-service-card ${size}`} key={title}>
                  <div className="home-service-top"><span>{label}</span><Icon size={21} aria-hidden="true" /></div>
                  <div><h3>{title}</h3><p>{description}</p></div>
                  <Link href={href}>{detail}<ArrowRight size={15} /></Link>
                </article>
              ))}
            </div>
          </Container>
        </section>
        <Container>
          <BookingSteps />
        </Container>
        <Container>
          <section className="site-section home-catalog-section" id="katalog-produk" aria-labelledby="featured-catalog-title">
            <SectionHeader id="featured-catalog-title" eyebrow="Produk pilihan Technopark" title="Katalog siap dipesan" description="Lihat perangkat dan layanan yang tersedia saat ini." action={<Link className="site-link" href="/katalog">Semua katalog <ArrowRight size={16} /></Link>} />
            <FeaturedCatalog />
          </section>
          <section className="site-section home-works-section" aria-labelledby="home-works-title">
            <SectionHeader id="home-works-title" eyebrow="Portofolio siswa" title="Karya nyata hasil pembelajaran" description="Proyek dan penanganan yang sudah dipublikasikan oleh tim Untuk Dunia." action={<Link className="site-link" href="/karya">Semua karya <ArrowRight size={16} /></Link>} />
            {works.length ? <div className="public-card-grid karya-list-grid">{works.slice(0, 3).map((item) => <WorkCard key={item.id} item={item} />)}</div> : <EmptyState title="Belum ada karya yang dipublikasikan" description="Dokumentasi proyek akan tampil di sini setelah diterbitkan." />}
          </section>
        </Container>
        <section className="home-benefits-band"><Container><BenefitsTabs /></Container></section>
        <Container>
          <section className="site-section" aria-labelledby="location-section-title">
            <SectionHeader id="location-section-title" eyebrow="Kunjungi workshop" title="Technopark Bojonggede" description="Konsultasi dan pemeriksaan perangkat tersedia di workshop Untuk Dunia." />
            <MapCard />
          </section>
          <section className="site-section home-final-cta">
            <div className="site-cta"><div><h2>Perangkat Anda sedang bermasalah?</h2><p>Ceritakan kendala yang dialami. Kami akan membantu menentukan langkah pemeriksaan berikutnya.</p></div><ButtonLink href="/booking">Konsultasi &amp; Booking Service <ArrowRight size={16} /></ButtonLink></div>
          </section>
        </Container>
      </main>
      <Footer />
    </>
  );
}
