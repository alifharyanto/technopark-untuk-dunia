import { Footer, Header } from "@/components/site";
import { CardSkeletons, Container } from "@/components/public-ui";

export default function KaryaLoading() {
  return (
    <>
      <Header pathname="/karya" />
      <main id="main-content" className="site-main">
        <Container>
          <section className="public-page-heading">
            <span className="site-eyebrow">Karya Untuk Dunia</span>
            <h1>Memuat dokumentasi proyek</h1>
          </section>
          <CardSkeletons />
        </Container>
      </main>
      <Footer />
    </>
  );
}
