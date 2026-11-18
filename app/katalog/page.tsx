import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { Footer, Header, SectionEyebrow } from "@/components/site";
import CatalogGrid from "@/components/catalog-grid";

export default function CatalogPage() {
  return (
    <>
      <Header />
      <main className="inner-page">
        <div className="breadcrumb"><Link href="/">Beranda</Link><ChevronRight size={14} />Katalog</div>
        <section className="catalog-intro">
          <SectionEyebrow>DIRANCANG UNTUK KEBUTUHAN ANDA</SectionEyebrow>
          <h1>Teknologi, tanpa<br /><span>tebak-tebakan.</span></h1>
          <p>Temukan perangkat dan layanan yang tepat, dengan informasi dan harga yang transparan sejak awal.</p>
          <div className="catalog-intro-foot"><span>PRODUK PILIHAN & LAYANAN SERVICE</span><Link href="/booking">Butuh bantuan? Booking service <ArrowRight size={15} /></Link></div>
        </section>
        <section className="catalog-listing">
          <div className="section-heading"><div><SectionEyebrow>KATALOG</SectionEyebrow><h2>Produk & layanan</h2></div><span className="results-note">TERSEDIA UNTUK ANDA</span></div>
          <CatalogGrid />
        </section>
      </main>
      <Footer />
    </>
  );
}
