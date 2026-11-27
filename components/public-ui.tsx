import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import type { KaryaItem } from "@/lib/data";

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`site-container ${className}`.trim()}>{children}</div>;
}

export function WorkCard({ item }: { item: KaryaItem }) {
  return (
    <article className="work-card">
      <Link href={`/karya/${encodeURIComponent(item.slug)}`} className="work-card-link">
        <div className="work-card-image">
          {item.coverImage
            ? <Image src={item.coverImage} alt={item.title} fill sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw" />
            : <span className="work-card-image-fallback"><BriefcaseBusiness size={30} aria-hidden="true" /></span>}
        </div>
        <div className="work-card-content">
          <div className="work-card-meta">
            <span>{item.category}</span>
            {item.creatorName && <span>Oleh {item.creatorName}</span>}
            {item.projectDate && <time dateTime={item.projectDate}>{formatProjectDate(item.projectDate)}</time>}
          </div>
          <h3>{item.title}</h3>
          <p>{item.summary}</p>
          <span className="work-card-cta">Lihat detail <ArrowRight size={16} /></span>
        </div>
      </Link>
    </article>
  );
}

export function MapCard() {
  return (
    <section className="map-card" aria-labelledby="map-card-title">
      <div className="map-card-visual">
        <iframe
          title="Lokasi Technopark Bojonggede di Google Maps"
          src="https://www.google.com/maps?q=Technopark%20SMK%20Wira%20Buana%202%20Bojonggede&output=embed"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
      <div className="map-card-content">
        <div>
          <span className="site-eyebrow">Lokasi</span>
          <h3 id="map-card-title">Kunjungi workshop</h3>
          <address>JL. Camat Kanang No.13, Pabuaran, Bojonggede, Kabupaten Bogor, Jawa Barat 16921</address>
          <p>Senin–Jumat, 07.30–16.30 WIB</p>
        </div>
        <div className="map-card-actions">
          <ButtonLink href="https://www.google.com/maps/search/?api=1&query=Technopark%20SMK%20Wira%20Buana%202%20Bojonggede" target="_blank" rel="noreferrer" variant="outline">
            Buka di Google Maps <ArrowRight size={15} />
          </ButtonLink>
          <ButtonLink href="/booking" style={{color: "white"}}>Jadwalkan Kunjungan <ArrowRight size={15} /></ButtonLink>
        </div>
      </div>
    </section>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone = status.toLocaleLowerCase("id-ID");
  const variant = tone.includes("selesai") ? "success"
    : tone.includes("dibatalkan") || tone.includes("gagal") ? "danger"
      : tone.includes("siap") ? "ready"
        : tone.includes("dikonfirmasi") ? "info"
          : "warning";
  return <span className={`public-status-badge ${variant}`}><span aria-hidden="true" />{status}</span>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="public-empty-state">
      <BriefcaseBusiness size={24} aria-hidden="true" />
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function CardSkeletons({ count = 3 }: { count?: number }) {
  return (
    <div className="public-card-grid" aria-label="Memuat konten" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="public-card-skeleton" key={index}>
          <span />
          <i />
          <i />
        </div>
      ))}
    </div>
  );
}

export function formatProjectDate(value: string) {
  try {
    const raw = value.includes("T") ? value.slice(0, 10) : value;
    const date = new Date(`${raw}T00:00:00`);
    if (isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(date);
  } catch {
    return value;
  }
}
