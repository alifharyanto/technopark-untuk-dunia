import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Footer, Header, SectionEyebrow } from "@/components/site";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description:
    "Kenali Untuk Dunia, mitra teknologi yang menyediakan perangkat pilihan dan layanan service profesional.",
};

export default function AboutPage() {
  return (
    <>
      <Header />
      <main className="inner-page">
        <div className="breadcrumb">
          <Link href="/">Beranda</Link>
          <ChevronRight size={14} />
          Tentang
        </div>
        <section className="about-section">
          <div className="about-heading">
            <SectionEyebrow>TENTANG UNTUK DUNIA</SectionEyebrow>
            <h1>Lebih dari sekadar<br />urusan teknologi.</h1>
          </div>
          <div className="about-copy">
            <p className="lead-copy">
              Kami percaya setiap orang berhak mendapatkan teknologi yang bisa
              diandalkan—dan bantuan yang mudah dijangkau saat dibutuhkan.
            </p>
            <p>
              Untuk Dunia adalah mitra teknologi lokal yang menghubungkan
              perangkat berkualitas, layanan perbaikan transparan, dan dukungan
              manusiawi dalam satu tempat.
            </p>
            <div className="about-facts">
              <div><strong>2019</strong><span>Tahun berdiri</span></div>
              <div><strong>1.200<span>+</span></strong><span>Perangkat ditangani</span></div>
              <div><strong>4,9<span>/5</span></strong><span>Kepuasan pelanggan</span></div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
