"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/tentang", label: "Tentang" },
  { href: "/katalog", label: "Katalog" },
  { href: "/karya", label: "Karya" },
  { href: "/kontak", label: "Kontak" },
];

function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileNav({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mobile-nav">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button type="button" variant="outline" size="icon" className="mobile-nav-trigger" aria-label="Buka navigasi" />}>
          <Menu size={20} strokeWidth={1.75} />
        </SheetTrigger>
        <SheetContent side="right" showCloseButton={false} className="mobile-nav-sheet">
          <SheetHeader className="mobile-nav-sheet-header">
            <SheetTitle>Navigasi</SheetTitle>
            <SheetClose render={<Button type="button" variant="ghost" size="icon-sm" aria-label="Tutup navigasi" />}>
              <X size={18} />
            </SheetClose>
          </SheetHeader>
          <nav className="mobile-nav-links" aria-label="Navigasi mobile">
            {navigation.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActivePath(pathname, href) ? "page" : undefined}
                className={isActivePath(pathname, href) ? "is-active" : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            ))}
            <ButtonLink href="/booking" className="mobile-nav-booking" onClick={() => setOpen(false)}>
              Booking Service <ArrowUpRight size={16} />
            </ButtonLink>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function SiteHeader({ pathname = "" }: { pathname?: string }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateScrollState = () => setScrolled(window.scrollY > 0);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="site-header-inner">
        <Link href="/" className="site-brand" aria-label="Untuk Dunia, Beranda">
          <Image src="/logo/untuk-dunia.png" alt="Untuk Dunia" className="header-logo" width={140} height={56} priority />
        </Link>
        <nav className="main-nav" aria-label="Navigasi utama">
          {navigation.map(({ href, label }) => {
            const active = isActivePath(pathname, href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined} className={active ? "is-active" : undefined}>
                {label}
              </Link>
            );
          })}
        </nav>
        <ButtonLink href="/booking" className="header-cta">
          Booking Service <ArrowUpRight size={16} />
        </ButtonLink>
        <MobileNav pathname={pathname} />
      </div>
    </header>
  );
}

export function Header({ pathname }: { pathname?: string }) {
  return <SiteHeader pathname={pathname} />;
}
