import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/site";
import { Container } from "@/components/public-ui";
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
          <Link className="back-link" href="/katalog"><ArrowLeft size={16} /> Kembali ke katalog</Link>
          <div className="catalog-detail-layout">
            <div className="catalog-detail-image">
              <Image src={item.image} alt={item.name} fill priority sizes="(max-width: 768px) 100vw, 55vw" />
            </div>
            <div className="catalog-detail-content">
              <span className="catalog-detail-category">{item.category}</span>
              <h1>{item.name}</h1>
              <p>{item.description}</p>
              <div className="catalog-detail-meta">
                <strong>{formatRupiah(item.price)}</strong>
                <span>{item.category === "Produk" ? (item.stock > 0 ? `Stok tersisa ${item.stock}` : "Stok habis") : "Estimasi setelah pemeriksaan"}</span>
              </div>
              {item.category === "Produk" && item.stock > 0 ? (
                <ButtonLink href={`/checkout/${encodeURIComponent(item.slug)}`} className="catalog-detail-order">Pesan sekarang</ButtonLink>
              ) : item.category === "Layanan" ? (
                <ButtonLink href={item.slug === "printing" || item.name.toLocaleLowerCase("id-ID") === "printing" ? "/print/detail/booking" : "/booking"} className="catalog-detail-order">Booking service</ButtonLink>
              ) : (
                <button type="button" className="catalog-detail-order" disabled>Pesan sekarang</button>
              )}
              <small>Pembayaran dilakukan di tempat saat pesanan diterima.</small>
              <small>Pengambilan di workshop Technopark Bojonggede.</small>
            </div>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
