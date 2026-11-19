import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Header } from "@/components/site";
import CatalogGrid from "@/components/catalog-grid";

export const metadata: Metadata = {
  title: "Katalog",
  description: "Perangkat terkurasi dan layanan service Technopark SMK Wira Buana 2 Bojonggede.",
};

export default function CatalogPage() {
  return (
    <>
      <Header />
      <main className="main-content">
        <div className="page-head">
          <span className="kicker">Katalog</span>
          <h1>Perangkat & Layanan</h1>
          <p>
            Informasi spesifikasi dan estimasi biaya transparan tanpa biaya tersembunyi.
          </p>
        </div>

        <CatalogGrid />
      </main>
      <Footer />
    </>
  );
}
