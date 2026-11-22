import { Footer, Header } from "@/components/site";
import { Container } from "@/components/public-ui";
import { ButtonLink } from "@/components/ui/button-link";

export default function KaryaNotFound() {
  return (
    <>
      <Header pathname="/karya" />
      <main id="main-content" className="site-main">
        <Container>
          <section className="site-error-state">
            <span className="site-eyebrow">Karya tidak ditemukan</span>
            <h1>Halaman proyek ini tidak tersedia.</h1>
            <p>Alamatnya mungkin berubah atau proyeknya sudah tidak dipublikasikan.</p>
            <ButtonLink href="/karya">Lihat semua karya</ButtonLink>
          </section>
        </Container>
      </main>
      <Footer />
    </>
  );
}
