import type { Metadata } from "next";
import { Footer, Header } from "@/components/site";
import { Container } from "@/components/public-ui";
import ContactForm from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Kontak",
  description: "Hubungi Untuk Dunia melalui form kontak atau WhatsApp.",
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
        <Container className="contact-page">
          <ContactForm whatsappUrl={whatsappUrl} />
        </Container>
      </main>
      <Footer />
    </>
  );
}
