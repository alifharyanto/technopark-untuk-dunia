import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Footer, Header, SectionHeader } from "@/components/site";
import { Container, EmptyState, WorkCard } from "@/components/public-ui";
import { getPublishedKarya } from "@/lib/karya-cache";
import { ButtonLink } from "@/components/ui/button-link";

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
      <main id="main-content" className="site-main">
        <Container className="karya-list-page">
          <section className="public-page-heading">
            <h1>Perangkat kembali siap dipakai.</h1>
            <p>Catatan pekerjaan tim kami—mulai dari perbaikan laptop sampai pemasangan jaringan di sekitar Bojonggede.</p>
          </section>
          {items.length ? (
            <section aria-label="Daftar karya">
              <SectionHeader title="Proyek terbaru" description={`${items.length} proyek dan penanganan yang sudah dipublikasikan.`} />
              <div className="public-card-grid karya-list-grid">
                {items.map((item) => <WorkCard key={item.id} item={item} />)}
              </div>
            </section>
          ) : (
            <EmptyState
              title="Belum ada karya yang dipublikasikan"
              description="Dokumentasi proyek akan tampil di sini setelah tim Untuk Dunia menerbitkannya."
              action={<ButtonLink href="/kontak">Tanyakan layanan <ArrowRight size={16} /></ButtonLink>}
            />
          )}
        </Container>
      </main>
      <Footer />
    </>
  );
}
