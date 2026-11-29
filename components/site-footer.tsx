import Image from "next/image";
import Link from "next/link";

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/tentang", label: "Tentang" },
  { href: "/katalog", label: "Katalog" },
  { href: "/karya", label: "Karya" },
  { href: "/kontak", label: "Kontak" },
  { href: "/booking", label: "Pesan / Booking" },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-main">
          <div className="footer-brand">
            <Link href="/" aria-label="Untuk Dunia, Beranda">
              <Image src="/assets/logo/untuk-dunia.png" alt="Untuk Dunia" width={132} height={54} className="footer-logo" />
            </Link>
            <p>Technopark &amp; Teaching Factory SMK Wira Buana Bogor. Menghubungkan potensi vokasi dengan layanan teknologi yang bertanggung jawab.</p>
          </div>
          <nav className="footer-nav" aria-label="Navigasi footer">
            <strong>Jelajahi</strong>
            {navigation.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
          </nav>
          <div className="footer-contact">
            <strong>Jam Operasional</strong>
            <p>Senin–Jumat, 07.30–16.30 WIB</p>
            <p>Sabtu, Minggu, dan hari libur: tutup</p>
          </div>
          <div className="footer-contact">
            <strong>Kontak &amp; Lokasi</strong>
            <p>JL. Camat Kanang No.13, Pabuaran, Bojonggede, Bogor 16921</p>
            <p>Technopark SMKS Wira Buana 2</p>
          </div>
          <nav className="footer-nav footer-quick-links" aria-label="Tautan cepat">
            <strong>Tautan Cepat</strong>
            <Link href="/katalog">Layanan Produksi IT</Link>
            <Link href="/karya">Portofolio &amp; Karya Siswa</Link>
            <Link href="/rating">Ulasan &amp; Rating Pelanggan</Link>
            <Link href="/kontak">Hubungi Kami</Link>
            <Link href="/booking">Pemesanan &amp; Kerja Sama</Link>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Untuk Dunia Technopark · SMK Wira Buana Bogor</span>
        </div>
      </div>
    </footer>
  );
}

export function Footer() {
  return <SiteFooter />;
}
