import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/site";
import { Container } from "@/components/public-ui";
import { CatalogDetailQr } from "@/components/sections/katalog/detail-qr";
import { formatRupiah } from "@/lib/data";
import { findCatalogItemBySlug } from "@/lib/db";
import { ButtonLink } from "@/components/ui/button-link";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await findCatalogItemBySlug(slug);
  return item ? { title: item.name, description: item.description } : { title: "Produk tidak ditemukan" };
}

export default function CatalogDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<><Header pathname="/katalog" /><main id="main-content" className="site-main"><Container><p role="status">Memuat produk...</p></Container></main><Footer /></>}>
      <CatalogDetailContent params={params} />
    </Suspense>
  );
}

async function CatalogDetailContent({ params }: PageProps) {
  const { slug } = await params;
  const item = await findCatalogItemBySlug(slug);
  if (!item) notFound();

  return (
    <>
      <Header pathname="/katalog" />
      <main id="main-content" className="site-main">
        <Container className="catalog-detail-page">
          <nav className="catalog-detail-breadcrumb" aria-label="Breadcrumb"><Link href="/">Beranda</Link><span>/</span><Link href="/katalog">Katalog Produk</Link><span>/</span><span>{item.name}</span></nav>
          <div className="catalog-product-detail">
            <div className="catalog-product-main">
              <header className="catalog-product-heading">
                <div><span className="catalog-detail-category">{item.category}</span><span className={item.category === "Produk" && item.stock < 1 ? "catalog-stock-badge unavailable" : "catalog-stock-badge"}>{item.category === "Produk" ? (item.stock > 0 ? `Stok tersedia: ${item.stock}` : "Stok habis") : "Layanan tersedia"}</span></div>
                <h1>{item.name}</h1>
                <p>{item.description}</p>
              </header>
              <div className="catalog-detail-image">
                <Image src={item.image} alt={item.name} fill priority sizes="(max-width: 768px) 100vw, 65vw" />
              </div>
              <section className="catalog-detail-information" aria-labelledby="catalog-detail-info-title">
                <span className="site-eyebrow">Informasi item</span>
                <h2 id="catalog-detail-info-title">Tentang {item.name}</h2>
                <p>{item.description}</p>
                <div className="catalog-detail-facts"><div><span>Kategori</span><strong>{item.category}</strong></div><div><span>Ketersediaan</span><strong>{item.category === "Produk" ? (item.stock > 0 ? `${item.stock} unit` : "Stok habis") : "Booking dibuka"}</strong></div></div>
              </section>
            </div>
            <aside className="catalog-purchase-sidebar">
              <section className="catalog-purchase-card" aria-label="Ringkasan pemesanan">
                <span className="catalog-purchase-label">Harga {item.category === "Produk" ? "produk" : "layanan"}</span>
                <strong className="catalog-purchase-price">{formatRupiah(item.price)}</strong>
                <p>{item.category === "Produk" ? "Pembayaran dilakukan di tempat saat pesanan diterima." : "Biaya akhir dikonfirmasi setelah pemeriksaan kebutuhan."}</p>
                <div className={item.category === "Produk" && item.stock < 1 ? "catalog-purchase-stock unavailable" : "catalog-purchase-stock"}>{item.category === "Produk" ? (item.stock > 0 ? `Tersedia ${item.stock} unit` : "Stok sedang habis") : "Ajukan jadwal layanan"}</div>
                {item.category === "Produk" && item.stock > 0 ? (
                  <ButtonLink href={`/checkout/${encodeURIComponent(item.slug)}`} className="catalog-detail-order">Pesan unit sekarang</ButtonLink>
                ) : item.category === "Layanan" ? (
                  <ButtonLink href={item.slug === "printing" || item.name.toLocaleLowerCase("id-ID") === "printing" ? "/print/detail/booking" : "/booking"} className="catalog-detail-order">Booking layanan</ButtonLink>
                ) : (
                  <button type="button" className="catalog-detail-order" disabled>Pesan unit</button>
                )}
                <div className="catalog-purchase-notes"><span>Pembayaran di tempat</span><span>Pengambilan di workshop Technopark</span></div>
                <CatalogDetailQr href={item.category === "Produk" ? `/checkout/${encodeURIComponent(item.slug)}` : item.slug === "printing" ? "/print/detail/booking" : "/booking"} />
              </section>
              <section className="catalog-purchase-help"><strong>Butuh spesifikasi khusus?</strong><p>Hubungi tim Untuk Dunia untuk mendiskusikan kebutuhan produk atau layanan.</p><Link href="/kontak">Konsultasi kebutuhan <ArrowLeft size={15} /></Link></section>
            </aside>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
