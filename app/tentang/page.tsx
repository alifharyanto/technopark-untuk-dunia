import type { Metadata } from "next";
import { Footer, Header } from "@/components/site";
import { AboutCallToAction, AboutDivisions, AboutHero, AboutPartners, AboutPillars, AboutStandards, AboutTestimonialsAndSocials } from "@/components/sections/tentang/sections";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description: "Kenali Untuk Dunia, Technopark dan Teaching Factory SMK Wira Buana Bogor.",
  openGraph: {
    type: "website",
    title: "Tentang Untuk Dunia Technopark",
    description: "Kenali kegiatan Teaching Factory dan unit produksi SMK Wira Buana Bogor.",
  },
};

export default function AboutPage() {
  return (
    <>
      <Header pathname="/tentang" />
      <main id="main-content" className="site-main about-stitch-page">
        <AboutHero />
        <AboutPillars />
        <AboutStandards />
        <AboutDivisions />
        <AboutPartners />
        <AboutTestimonialsAndSocials />
        <AboutCallToAction />
      </main>
      <Footer />
    </>
  );
}
