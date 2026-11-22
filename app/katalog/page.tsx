import type { Metadata } from "next";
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
        <Container>
          <section className="public-page-heading">
            <h1>Perangkat & layanan</h1>
            <p>Informasi spesifikasi dan estimasi biaya transparan tanpa biaya tersembunyi.</p>
          </section>
          <CatalogGrid />
        </Container>
      </main>
      <Footer />
    </>
  );
}
