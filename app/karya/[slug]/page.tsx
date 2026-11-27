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

  const dateValue = item.projectDate ?? item.createdAt;
  const formattedDate = dateValue ? formatProjectDate(dateValue) : null;

  return (
    <>
      <Header pathname="/karya" />
      <main id="main-content" className="site-main karya-detail-page">
        <Container>
          {/* Top Navigation Bar: Back link on left, Breadcrumb on right */}
          <div className="karya-detail-topbar">
            <Link className="karya-detail-back" href="/karya">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Kembali ke Karya</span>
            </Link>
            <nav className="karya-detail-breadcrumb" aria-label="Breadcrumb">
              <span>UNTUK DUNIA</span>
              <span className="karya-breadcrumb-sep">/</span>
              <span>KARYA</span>
              <span className="karya-breadcrumb-sep">/</span>
              <span className="karya-breadcrumb-current">{item.category.toUpperCase()}</span>
            </nav>
          </div>

          {/* Split Hero: Left Info, Right Media */}
          <article className="karya-detail-hero">
            <div className="karya-detail-info">

              {/* Title */}
              <h1 className="karya-detail-title">{item.title}</h1>

              {/* Summary Lead Description */}
              <p className="karya-detail-summary">{item.summary}</p>

              {/* Creator, Class, Unit, Angkatan & Date Info (Clean Typography) */}
              <div className="karya-detail-meta-clean">
                <div className="karya-clean-meta-item">
                  <span className="karya-clean-meta-label">Pembuat</span>
                  <span className="karya-clean-meta-value">
                    {item.creatorName || "Teaching Factory SMK Wira Buana"}
                  </span>
                </div>

                {item.creatorTeam ? (
                  <div className="karya-clean-meta-item">
                    <span className="karya-clean-meta-label">Tim</span>
                    <span className="karya-clean-meta-value">{item.creatorTeam}</span>
                  </div>
                ) : null}

                {item.creatorClass ? (
                  <div className="karya-clean-meta-item">
                    <span className="karya-clean-meta-label">Kelas & Jurusan</span>
                    <span className="karya-clean-meta-value">{item.creatorClass}</span>
                  </div>
                ) : null}

                {item.creatorUnit ? (
                  <div className="karya-clean-meta-item">
                    <span className="karya-clean-meta-label">Unit</span>
                    <span className="karya-clean-meta-value">{item.creatorUnit}</span>
                  </div>
                ) : null}

                {item.creatorBatch ? (
                  <div className="karya-clean-meta-item">
                    <span className="karya-clean-meta-label">Angkatan</span>
                    <span className="karya-clean-meta-value">Angkatan {item.creatorBatch}</span>
                  </div>
                ) : null}

                {formattedDate ? (
                  <div className="karya-clean-meta-item">
                    <span className="karya-clean-meta-label">Tanggal Rilis</span>
                    <time className="karya-clean-meta-value" dateTime={dateValue}>
                      {formattedDate}
                    </time>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right Media Card */}
            <div className="karya-detail-media">
              <div className="karya-detail-media-inner">
                {item.coverImage ? (
                  <Image
                    src={item.coverImage}
                    alt={item.title}
                    fill
                    priority
                    sizes="(max-width: 900px) 100vw, 50vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="karya-detail-placeholder">
                    <span>{item.category}</span>
                    <strong>{item.title}</strong>
                  </div>
                )}
              </div>
            </div>
          </article>

          {/* Extended Content / Story Section if available */}
          {item.content && item.content.trim() !== item.summary.trim() && (
            <section className="karya-detail-content-wrap">
              <div className="karya-detail-content-card">
                <h2>Dokumentasi & Proses Pengerjaan</h2>
                <div className="karya-detail-paragraphs">
                  {item.content
                    .split(/\n{2,}/)
                    .filter(Boolean)
                    .map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                </div>
              </div>
            </section>
          )}
        </Container>
      </main>
      <Footer />
    </>
  );
}
