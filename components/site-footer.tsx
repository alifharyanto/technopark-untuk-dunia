import Image from "next/image";
import Link from "next/link";

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/tentang", label: "Tentang" },
  { href: "/katalog", label: "Katalog" },
  { href: "/karya", label: "Karya" },
  { href: "/kontak", label: "Kontak" },
  { href: "/booking", label: "Booking Service" },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-main">
          <div className="footer-brand">
            <Link href="/" aria-label="Untuk Dunia, Beranda">
              <Image src="/logo/untuk-dunia.png" alt="Untuk Dunia" width={132} height={53} className="footer-logo" />
            </Link>
            <p>Technopark SMK Wira Buana 2 Bojonggede. Perangkat terkurasi dan layanan service profesional.</p>
          </div>
          <nav className="footer-nav" aria-label="Navigasi footer">
            <strong>Jelajahi</strong>
            {navigation.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
          </nav>
          <div className="footer-contact">
            <strong>Workshop</strong>
            <p>JL. Camat Kanang No.13, Pabuaran, Bojonggede, Bogor 16921</p>
            <p>Senin–Sabtu, 09.00–18.00 WIB</p>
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

export function Footer() {
  return <SiteFooter />;
}
