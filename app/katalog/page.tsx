import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Header } from "@/components/site";
import { Container } from "@/components/public-ui";
import CatalogGrid from "@/components/catalog-grid";

export const metadata: Metadata = {
  title: "Katalog",
  description: "Perangkat terkurasi dan layanan service Technopark SMK Wira Buana 2 Bojonggede.",
};

export default function CatalogPage() {
  return (
    <>
      <Header pathname="/katalog" />
      <main id="main-content" className="site-main">
        <section className="catalog-page-intro">
          <Container>
            <nav className="catalog-breadcrumb" aria-label="Breadcrumb"><Link href="/">Technopark</Link><span>/</span><span>Katalog produk &amp; layanan unit produksi</span></nav>
            <h1>Katalog Produk &amp; Hardware IT Vokasi</h1>
            <p>Perangkat, komponen, dan layanan teknologi untuk kebutuhan sekolah, usaha, dan penggunaan sehari-hari.</p>
          </Container>
        </section>
        <Container>
          <CatalogGrid />
        </Container>
      </main>
      <Footer />
    </>
  );
}
