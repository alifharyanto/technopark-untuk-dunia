import type { Metadata } from "next";
import { Footer, Header } from "@/components/site";
import { getPublishedKarya } from "@/lib/karya-cache";
import { ProjectGallery } from "@/components/sections/karya/project-gallery";

export const metadata: Metadata = {
  title: "Karya",
  description: "Dokumentasi perbaikan perangkat, rakitan PC, dan instalasi jaringan oleh tim Untuk Dunia di Bojonggede.",
  openGraph: {
    type: "website",
    title: "Karya Untuk Dunia",
    description: "Dokumentasi perbaikan perangkat, rakitan PC, dan instalasi jaringan oleh tim Untuk Dunia di Bojonggede.",
  },
  twitter: {
    card: "summary",
    title: "Karya Untuk Dunia",
    description: "Dokumentasi perbaikan perangkat, rakitan PC, dan instalasi jaringan oleh tim Untuk Dunia di Bojonggede.",
  },
};

export default async function KaryaPage() {
  const items = await getPublishedKarya();

  return (
    <>
      <Header pathname="/karya" />
      <main id="main-content" className="site-main project-page"><ProjectGallery items={items} /></main>
      <Footer />
    </>
  );
}
