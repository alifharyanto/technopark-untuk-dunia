import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer, Header, SectionHeader } from "@/components/site";
import { FeaturedCatalog } from "@/components/featured-catalog";
import { Container, MapCard } from "@/components/public-ui";
import { PublicHero } from "@/components/public-hero";
import { ButtonLink } from "@/components/ui/button-link";

export default function Home() {
  return (
    <>
      <Header pathname="/" />
      <main id="main-content" className="site-main">
        <PublicHero />
        <section className="manifesto" aria-label="Manifesto Untuk Dunia">
          <Container>
            <h2>Teknologi untuk hidupmu maju.</h2>
          </Container>
        </section>
        <Container>
          <section className="work-method" aria-labelledby="work-method-title">
            <SectionHeader id="work-method-title" title="Apa yang kami kerjakan" description="Tiga cara kami membantu perangkat kembali berguna." />
            <div className="work-method-grid">
              <article className="work-method-feature">
                <span>01</span>
                <h3>Perangkat terkurasi</h3>
                <p>Laptop dan komponen dipilih dari kebutuhan nyata, riwayat jelas, dan kesiapan pakai.</p>
              </article>
              <article className="work-method-small">
                <span>02</span>
                <h3>Perbaikan jujur</h3>
                <p>Diagnosa terbuka sebelum biaya diputuskan.</p>
              </article>
              <article className="work-method-small">
                <span>03</span>
                <h3>Teknisi ke lokasi</h3>
                <p>Bantuan langsung saat perangkat sulit dibawa.</p>
              </article>
            </div>
          </section>

          <section className="impact-band" aria-label="Dampak workshop">
            <div><strong>30</strong><span>hari garansi service</span></div>
            <div><strong>3</strong><span>langkah: cek, jelas, perbaiki</span></div>
            <div><strong>100%</strong><span>estimasi dijelaskan dulu</span></div>
          </section>

          <section className="site-section" aria-labelledby="featured-catalog-title">
            <SectionHeader
              id="featured-catalog-title"
              title="Produk & layanan"
              description="Pilihan perangkat dan bantuan teknis untuk kebutuhan sehari-hari."
              action={<Link className="site-link" href="/katalog">Semua katalog <ArrowRight size={16} /></Link>}
            />
            <FeaturedCatalog />
          </section>

          <section className="site-section" aria-labelledby="location-section-title">
            <SectionHeader
              id="location-section-title"
              eyebrow="Kunjungi workshop"
              title="Technopark Bojonggede"
              description="Datang untuk konsultasi, pemeriksaan perangkat, atau mengambil pesanan."
            />
            <MapCard />
          </section>

          <section className="site-section">
            <div className="site-cta">
              <div>
                <h2>Perangkat Anda sedang bermasalah?</h2>
                <p>Ceritakan kendala yang Anda alami. Kami bantu carikan solusi yang paling masuk akal.</p>
              </div>
              <ButtonLink href="/booking">Konsultasi & Booking Service <ArrowRight size={16} /></ButtonLink>
            </div>
          </section>
        </Container>
      </main>
      <Footer />
    </>
  );
}
