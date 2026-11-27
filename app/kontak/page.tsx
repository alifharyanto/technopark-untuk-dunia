import type { Metadata } from "next";
import { Footer, Header } from "@/components/site";
import { Container } from "@/components/public-ui";
import ContactForm from "@/components/contact-form";
import { ContactFaq, ContactHeading, ContactInfoCards } from "@/components/sections/kontak/contact-sections";
import { MapCard } from "@/components/public-ui";

export const metadata: Metadata = {
  title: "Kontak",
  description: "Hubungi Untuk Dunia melalui form kontak atau WhatsApp.",
  openGraph: {
    type: "website",
    title: "Kontak Untuk Dunia Technopark",
    description: "Hubungi tim Untuk Dunia untuk konsultasi, booking servis, dan kerja sama Teaching Factory.",
  },
};

function getWhatsAppUrl() {
  const rawNumber = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP_NUMBER ?? "";
  const number = rawNumber.replace(/\D/g, "");
  if (number.length < 10 || number.length > 15) {
    console.warn("Tombol WhatsApp publik dinonaktifkan karena NEXT_PUBLIC_CONTACT_WHATSAPP_NUMBER belum diatur dengan benar.");
    return undefined;
  }
  return `https://wa.me/${number}`;
}

export default function ContactPage() {
  const whatsappUrl = getWhatsAppUrl();

  return (
    <>
      <Header pathname="/kontak" />
      <main id="main-content" className="site-main">
        <ContactHeading hasWhatsApp={Boolean(whatsappUrl)} />
        <Container className="contact-page">
          <ContactInfoCards whatsappUrl={whatsappUrl} />
          <div className="contact-stitch-layout">
            <div className="contact-form-column"><ContactForm whatsappUrl={whatsappUrl} /></div>
            <aside className="contact-map-column"><MapCard /></aside>
          </div>
        </Container>
        <ContactFaq />
      </main>
      <Footer />
    </>
  );
}
