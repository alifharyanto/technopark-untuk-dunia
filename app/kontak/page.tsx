import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Footer, Header } from "@/components/site";
import ContactForm from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Kontak",
  description: "Hubungi Untuk Dunia melalui form kontak atau WhatsApp.",
};

export default function ContactPage() {
  return (
    <>
      <Header />
      <main className="inner-page contact-page">
        <div className="breadcrumb">
          <Link href="/">Beranda</Link>
          <ChevronRight size={14} />
          <span>Kontak</span>
        </div>
        <ContactForm />
      </main>
      <Footer />
    </>
  );
}
