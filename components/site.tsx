import Link from "next/link";
import Image from "next/image";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronRight, Cpu, MapPin, ShieldCheck, Wrench } from "lucide-react";

export function Header() {
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Untuk Dunia, halaman beranda">
        <Image src="/logo/untuk-dunia.png" alt="Untuk Dunia" className="header-logo" width={949} height={388} />
      </Link>
      <nav className="main-nav" aria-label="Navigasi utama">
        <Link href="/#beranda">Beranda</Link>
        <Link href="/tentang">Tentang</Link>
        <Link href="/katalog">Katalog</Link>
      </nav>
      <Link className="button button-dark header-cta" href="/booking">Booking service <ArrowUpRight size={16} /></Link>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <Link className="brand footer-brand" href="/">
      <img src="/logo/untuk-dunia.png" alt="Untuk Dunia" className="footer-logo" width={125} height={125} />
      </Link>
      <span>Technopark SMK Wira Buana 2</span>
      <span>Untuk Dunia</span>
    </footer>
  );
}

export function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <div className="eyebrow"><span className="eyebrow-dot" />{children}</div>;
}

export function FeatureStrip() {
  return (
    <div className="feature-strip">
      <div><ShieldCheck size={18} /><span>Garansi pengerjaan</span></div>
      <div><Wrench size={18} /><span>Teknisi berpengalaman</span></div>
      <div><MapPin size={18} /><span>Layanan ke lokasi</span></div>
      <Link href="/booking">Kenali layanan kami <ChevronRight size={16} /></Link>
    </div>
  );
}

export function Callout() {
  return (
    <section className="callout">
      <div>
        <h2>Perangkat bermasalah?<br />Kami siap membantu.</h2>
        <p>Ceritakan kendala Anda. Teknisi kami akan membantu menemukan solusi yang tepat.</p>
      </div>
      <Link href="/booking" className="button button-blue">Jadwalkan Service <ArrowDownRight size={17} /></Link>
    </section>
  );
}

export function ArrowLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link className="text-link" href={href}>{children}<ArrowRight size={16} /></Link>;
}

export function CheckItem({ children }: { children: React.ReactNode }) {
  return <span className="check-item"><Check size={14} />{children}</span>;
}
