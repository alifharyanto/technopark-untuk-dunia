import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/public-ui";
import { ButtonLink } from "@/components/ui/button-link";

export function PublicHero() {
  return (
    <section className="public-hero">
      <video className="public-hero-video" autoPlay loop muted playsInline preload="auto" aria-hidden="true">
        <source src="/video/intro.mp4" type="video/mp4" />
      </video>
      <div className="public-hero-overlay" aria-hidden="true" />
      <Container>
        <div className="public-hero-copy">
          <h1>Teknologi untuk langkahmu maju.</h1>
          <p>Perangkat terkurasi dan service profesional dari Technopark Bojonggede.</p>
          <div className="public-hero-actions">
            <ButtonLink href="/booking" className="public-hero-primary">Gabung sekarang <ArrowRight size={17} /></ButtonLink>
            <Link href="/katalog" className="public-hero-link">Lihat program</Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
