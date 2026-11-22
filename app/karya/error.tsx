"use client";

import { useEffect } from "react";
import { Footer, Header } from "@/components/site";
import { Container } from "@/components/public-ui";
import { Button } from "@/components/ui/button";

export default function KaryaError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Halaman Karya gagal dimuat.", error);
  }, [error]);

  return (
    <>
      <Header pathname="/karya" />
      <main id="main-content" className="site-main">
        <Container>
          <section className="site-error-state" role="alert">
            <span className="site-eyebrow">Karya belum tersedia</span>
            <h1>Dokumentasi proyek gagal dimuat.</h1>
            <p>Coba muat ulang halaman. Jika kendala berlanjut, hubungi tim Untuk Dunia.</p>
            <Button type="button" onClick={reset}>Coba lagi</Button>
          </section>
        </Container>
      </main>
      <Footer />
    </>
  );
}
