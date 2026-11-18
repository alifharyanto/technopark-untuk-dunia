"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, CircleCheck, Clock3, Headphones, MapPin, ShieldCheck, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { ArrowLink, Callout, FeatureStrip, Footer, Header, SectionEyebrow } from "@/components/site";
import { ProductCard } from "@/components/product-card";
import { initialCatalog, type CatalogItem } from "@/lib/data";
import { fetchCatalog } from "@/lib/api";

export default function Home() {
  const [catalog, setCatalog] = useState<CatalogItem[]>(initialCatalog);
  const [catalogError, setCatalogError] = useState("");

  useEffect(() => {
    fetchCatalog().then(setCatalog).catch((reason: unknown) => setCatalogError(reason instanceof Error ? reason.message : "Katalog gagal dimuat."));
  }, []);

  return (
    <>
      <Header />
      <main>
        <section className="hero-section" id="beranda">
          <div className="hero-copy">
            <h1 className="cta-top">Technopark<br /><span className="cta-bottom">untuk dunia.</span></h1>
            <p className="hero-description">Dari perangkat pilihan sampai service profesional, kami hadir untuk membuat teknologi terasa lebih mudah dan dekat.</p>
            <div className="hero-actions">
              <Link href="/katalog" className="button button-blue">Jelajahi katalog <ArrowUpRight size={17} /></Link>
              <Link href="/booking" className="button button-outline">Booking service <ArrowRight size={16} /></Link>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-photo" role="img" aria-label="Teknisi sedang memperbaiki perangkat komputer" />
            <div className="hero-note">
              <div className="note-icon"><Wrench size={17} /></div>
              <div><strong>Solusi yang tepat.</strong><span>Bukan sekadar ganti perangkat.</span></div>
              <ArrowUpRight size={17} />
            </div>
          </div>
        </section>

        <FeatureStrip />

        <section className="service-band">
          <div className="service-band-intro">
            <h2>Semua yang Anda<br />butuhkan. Satu tempat.</h2>
          </div>
          <div className="service-points">
            <div className="service-point"><span className="service-number">01</span><div><h3>Perangkat pilihan</h3><p>Produk teknologi terkurasi dengan kualitas dan harga yang jelas.</p></div><ArrowUpRight size={18} /></div>
            <div className="service-point"><span className="service-number">02</span><div><h3>Service profesional</h3><p>Diagnostik, perbaikan, dan upgrade oleh teknisi berpengalaman.</p></div><ArrowUpRight size={18} /></div>
            <div className="service-point"><span className="service-number">03</span><div><h3>Datang ke lokasi</h3><p>Jadwalkan kunjungan teknisi untuk kendala yang perlu ditangani di tempat.</p></div><ArrowUpRight size={18} /></div>
          </div>
        </section>

        <section className="section featured-section" id="pilihan">
          <div className="section-heading">
            <div><SectionEyebrow>PRODUK & LAYANAN</SectionEyebrow><h2>Solusi pilihan kami.</h2></div>
            <ArrowLink href="/katalog">Lihat seluruh katalog</ArrowLink>
          </div>
          <div className="product-grid">
            {catalog.slice(0, 3).map((item, index) => <ProductCard key={item.id} item={item} index={index} />)}
          </div>
          {catalogError && <p className="form-error" role="alert">{catalogError}</p>}
          <div className="catalog-footnote"><span><CircleCheck size={15} />Harga transparan, tanpa biaya tersembunyi</span><Link href="/katalog">Lihat semua produk <ArrowRight size={15} /></Link></div>
        </section>

        <section className="location-band">
          <div className="location-image" role="img" aria-label="Area kerja teknisi Untuk Dunia" />
          <div className="location-info">
            <h2>Kunjungi Alamat kami</h2>
            <p>Technopark SMK Wira Buana 2, JL. Camat Kanang No.13, Kelurahan Pabuaran, Kecamatan Bojonggede, Kabupaten Bogor</p>
            <div className="location-meta"><span><Clock3 size={15} />Senin–Sabtu, 09.00–18.00</span><span><MapPin size={15} />Jakarta Selatan</span></div>
            <Link href="/booking" className="text-link">Jadwalkan kunjungan <ArrowRight size={16} /></Link>
          </div>
          <div className="location-stamp"><Headphones size={18} /><span>SUPPORT<br />THAT CARES</span></div>
        </section>

        <section className="trust-row">
          <span><ShieldCheck size={17} />Garansi service 30 hari</span>
          <span><Wrench size={17} />Teknisi tersertifikasi</span>
          <span><MapPin size={17} />Tersedia layanan ke lokasi</span>
        </section>

        <div className="section callout-wrap"><Callout /></div>
      </main>
      <Footer />
    </>
  );
}
