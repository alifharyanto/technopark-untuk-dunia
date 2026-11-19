"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

export function Header() {
  const pathname = usePathname();

  const isActive = (path: string) => {
    if (path === "/" && pathname === "/") return true;
    if (path !== "/" && pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="brand" href="/" aria-label="Untuk Dunia">
          <Image
            src="/logo/untuk-dunia.png"
            alt="Untuk Dunia"
            className="header-logo"
            width={120}
            height={48}
            priority
          />
        </Link>

        <nav className="main-nav" aria-label="Navigasi">
          <Link href="/" className={isActive("/") ? "active" : ""}>
            Beranda
          </Link>
          <Link href="/tentang" className={isActive("/tentang") ? "active" : ""}>
            Tentang
          </Link>
          <Link href="/katalog" className={isActive("/katalog") ? "active" : ""}>
            Katalog
          </Link>
        </nav>

        <Link className="header-cta" href="/booking">
          <span>Booking Service</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </header>
  );
}

export function SectionEyebrow({
  children,
  kicker,
  title,
  description,
}: {
  children?: React.ReactNode;
  kicker?: string;
  title?: string;
  description?: string;
}) {
  if (children) {
    return <span className="section-eyebrow">{children}</span>;
  }
  return (
    <div className="section-eyebrow-group">
      {kicker && <span className="section-kicker">{kicker}</span>}
      {title && <h2 className="section-title">{title}</h2>}
      {description ? <p className="section-description">{description}</p> : null}
    </div>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <Image
              src="/logo/untuk-dunia.png"
              alt="Untuk Dunia"
              className="footer-logo"
              width={110}
              height={44}
            />
            <p>
              Technopark SMK Wira Buana 2 Bojonggede. Perangkat terkurasi dan layanan service profesional.
            </p>
          </div>

          <div className="footer-nav">
            <span className="footer-label">Menu</span>
            <Link href="/">Beranda</Link>
            <Link href="/tentang">Tentang</Link>
            <Link href="/katalog">Katalog</Link>
            <Link href="/booking">Booking</Link>
          </div>

          <div className="footer-contact">
            <span className="footer-label">Workshop</span>
            <p>
              JL. Camat Kanang No.13, Pabuaran, Bojonggede, Bogor 16921
            </p>
            <p className="footer-time">Senin – Sabtu, 09.00 – 18.00 WIB</p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Untuk Dunia</span>
          <span>Bojonggede, Indonesia</span>
        </div>
      </div>
    </footer>
  );
}
