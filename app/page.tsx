"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Footer, Header } from "@/components/site";
import { ProductCard } from "@/components/product-card";
import { initialCatalog, type CatalogItem } from "@/lib/data";
import { fetchCatalog } from "@/lib/api";

export default function Home() {
  const [catalog, setCatalog] = useState<CatalogItem[]>(initialCatalog);

  useEffect(() => {
    fetchCatalog().then(setCatalog).catch(() => {});
  }, []);

  return (
    <>
      <Header />
      <main className="main-content">
        {/* HERO SECTION */}
        <section className="hero">
          <div className="hero-text">
            <h1 className="hero-title">
              Technopark<br />untuk dunia.
            </h1>
            <p className="hero-desc">
              Dari perangkat pilihan sampai perbaikan profesional. Kami hadir di Bojonggede untuk membuat teknologi terasa mudah, jelas, dan dapat diandalkan.
            </p>
            <div className="hero-links">
              <Link href="/katalog" className="btn btn-primary">
                <span>Jelajahi Katalog</span>
                <ArrowUpRight size={16} />
              </Link>
              <Link href="/booking" className="btn btn-secondary">
                <span>Booking Service</span>
              </Link>
            </div>
          </div>

          <div className="hero-media">
            <div
              className="hero-image"
              role="img"
              aria-label="Teknisi bekerja di lab Untuk Dunia"
            />
          </div>
        </section>

        {/* VALUE PILLARS */}
        <section className="pillars">
          <div className="pillar">
            <span className="pillar-num">01</span>
            <h3>Perangkat Terpilih</h3>
            <p>Laptop dan komponen dengan kualitas dan riwayat yang jelas.</p>
          </div>
          <div className="pillar">
            <span className="pillar-num">02</span>
            <h3>Service Jujur</h3>
            <p>Diagnosa transparan, penjelasan terbuka, dan garansi 30 hari.</p>
          </div>
          <div className="pillar">
            <span className="pillar-num">03</span>
            <h3>Layanan ke Lokasi</h3>
            <p>Teknisi siap datang untuk kendala yang perlu ditangani di tempat.</p>
          </div>
        </section>

        {/* FEATURED PRODUCTS */}
        <section className="featured-section">
          <div className="section-head">
            <div>
              <span className="kicker">Katalog Pilihan</span>
              <h2>Produk & Layanan</h2>
            </div>
            <Link href="/katalog" className="see-all">
              <span>Semua katalog</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="catalog-grid">
            {catalog.slice(0, 3).map((item, index) => (
              <ProductCard key={item.id} item={item} index={index} />
            ))}
          </div>
        </section>

        {/* WORKSHOP LOCATION */}
        <section className="location-section">
          <div className="location-grid">
            <div className="location-content">
              <span className="kicker">Kunjungi Workshop</span>
              <h2>Technopark Bojonggede</h2>
              <p>
                JL. Camat Kanang No.13, Pabuaran, Bojonggede, Kabupaten Bogor, Jawa Barat 16921.
              </p>
              <div className="location-meta">
                <span>Senin – Sabtu, 09.00 – 18.00 WIB</span>
              </div>
              <div className="location-actions">
                <Link href="/booking" className="btn btn-primary">
                  <span>Jadwalkan Kunjungan</span>
                  <ArrowUpRight size={16} />
                </Link>
                <a
                  href="https://maps.app.goo.gl/fBUYWBVF5jvGjZYz8"
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  <span>Buka Peta</span>
                </a>
              </div>
            </div>
            <div className="location-map">
              <iframe
                src="https://maps.app.goo.gl/fBUYWBVF5jvGjZYz8"
                title="Peta lokasi Technopark Bojonggede"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </section>

        {/* SIMPLE CALLOUT */}
        <section className="simple-callout">
          <div className="simple-callout-card">
            <h2>Perangkat Anda sedang bermasalah?</h2>
            <p>Ceritakan kendala yang Anda alami. Kami bantu carikan solusi yang paling masuk akal.</p>
            <Link href="/booking" className="btn btn-primary">
              <span>Konsultasi & Booking Service</span>
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
