import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Footer, Header } from "@/components/site";
import { Container, formatProjectDate } from "@/components/public-ui";
import { getKaryaRedirect, getPublishedKaryaBySlug } from "@/lib/karya-cache";
import { getSiteOrigin } from "@/lib/site-url";
import { ButtonLink } from "@/components/ui/button-link";

type KaryaDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: KaryaDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPublishedKaryaBySlug(slug);
  if (!item) return { title: "Karya tidak ditemukan" };

  const origin = await getSiteOrigin();
  const image = item.coverImage ? new URL(item.coverImage, origin).toString() : undefined;
  return {
    title: item.title,
    description: item.summary,
    alternates: { canonical: new URL(`/karya/${encodeURIComponent(item.slug)}`, origin) },
    openGraph: {
      type: "article",
      title: item.title,
      description: item.summary,
      url: new URL(`/karya/${encodeURIComponent(item.slug)}`, origin),
      ...(image ? { images: [{ url: image, alt: item.title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: item.title,
      description: item.summary,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function KaryaDetailPage({ params }: KaryaDetailPageProps) {
  const { slug } = await params;
  const item = await getPublishedKaryaBySlug(slug);
  if (!item) {
    const redirectedSlug = await getKaryaRedirect(slug);
    if (redirectedSlug) permanentRedirect(`/karya/${encodeURIComponent(redirectedSlug)}`);
    notFound();
  }

  return (
    <>
      <Header pathname="/karya" />
      <main id="main-content" className="site-main">
        <Container className="work-detail-page">
          <Link className="back-link work-detail-back" href="/karya"><ArrowLeft size={16} /> Kembali ke karya</Link>
          <article>
            <header className="work-detail-heading">
              <span className="site-eyebrow">{item.category}</span>
              <h1>{item.title}</h1>
              <p>{item.summary}</p>
              <div className="work-detail-meta">
                <span>Untuk Dunia · Bojonggede</span>
                {item.projectDate && <time dateTime={item.projectDate}>{formatProjectDate(item.projectDate)}</time>}
              </div>
            </header>
            {item.coverImage && (
              <div className="work-detail-image">
                <Image src={item.coverImage} alt={item.title} fill priority sizes="(max-width: 768px) 100vw, 72rem" />
              </div>
            )}
            <div className="work-detail-content">
              {item.content.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
          </article>
          <section className="site-cta">
            <div><h2>Ada kendala serupa?</h2><p>Ceritakan kondisi perangkat. Tim kami akan membantu menentukan langkah pemeriksaan berikutnya.</p></div>
            <ButtonLink href="/booking">Booking Service <ArrowRight size={16} /></ButtonLink>
          </section>
        </Container>
      </main>
      <Footer />
    </>
  );
}
