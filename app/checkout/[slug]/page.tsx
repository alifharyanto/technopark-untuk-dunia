"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Footer, Header } from "@/components/site";
import { Container } from "@/components/public-ui";
import { createCatalogOrder, fetchCatalogItem } from "@/lib/api";
import { formatRupiah, type CatalogItem } from "@/lib/data";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function CheckoutPage() {
  return (
    <Suspense fallback={<><Header pathname="/katalog" /><main id="main-content" className="site-main"><Container><p role="status">Memuat checkout...</p></Container></main><Footer /></>}>
      <CheckoutContent />
    </Suspense>
  );
}

function CheckoutContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const [item, setItem] = useState<CatalogItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const slug = decodeURIComponent(params.slug);

  useEffect(() => {
    fetchCatalogItem(slug).then(setItem).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Produk gagal dimuat."));
  }, [slug]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item) return;
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      const order = await createCatalogOrder({
        catalogId: item.id,
        itemName: item.name,
        quantity,
        unitPrice: item.price,
        totalPrice: item.price * quantity,
        name: String(form.get("name") ?? "").trim(),
        phone: String(form.get("phone") ?? "").trim(),
        address: "Ambil di toko: JL. Camat Kanang No.13, Pabuaran, Bojonggede",
        note: String(form.get("note") ?? "").trim(),
        paymentMethod: "Bayar di tempat",
      });
      router.push(`/checkout/order/${encodeURIComponent(order.code)}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pesanan gagal dibuat.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!item && !error) {
    return (
      <>
        <Header pathname="/katalog" />
        <main id="main-content" className="site-main">
          <Container><p role="status" className="checkout-loading">Memuat pesanan...</p></Container>
        </main>
        <Footer />
      </>
    );
  }

  if (!item) {
    return (
      <>
        <Header pathname="/katalog" />
        <main id="main-content" className="site-main">
          <Container>
            <section className="site-error-state">
              <h1>Produk tidak tersedia</h1>
              <p>{error}</p>
              <Link className="back-link" href="/katalog"><ArrowLeft size={16} /> Kembali ke katalog</Link>
            </section>
          </Container>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header pathname="/katalog" />
      <main id="main-content" className="site-main">
        <Container className="checkout-page">
          <Link className="back-link" href={`/katalog/${encodeURIComponent(item.slug)}`}><ArrowLeft size={16} /> Kembali</Link>
          <div className="checkout-layout">
            <form className="checkout-form" onSubmit={submit}>
              <h1>Pesan produk</h1>
              <Label className="form-field"><span>Nama lengkap *</span><Input name="name" required maxLength={100} placeholder="Nama Anda" /></Label>
              <Label className="form-field"><span>Nomor telepon *</span><Input name="phone" type="tel" required maxLength={25} placeholder="0812..." /></Label>
              <Label className="form-field"><span>Deskripsi pesanan</span><Textarea name="note" maxLength={1500} rows={3} placeholder="Contoh: perlu bantuan pemasangan atau catatan khusus" /></Label>
              {error && <Alert variant="destructive" className="form-error"><AlertDescription>{error}</AlertDescription></Alert>}
              <Button type="submit" className="button button-blue" disabled={submitting || item.stock < 1}>
                {submitting ? "Memproses..." : "Pesan sekarang"}
              </Button>
            </form>
            <aside className="checkout-summary">
              <h2>{item.name}</h2>
              <div className="checkout-quantity">
                <span>Jumlah</span>
                <div>
                  <Button type="button" variant="outline" size="icon-sm" onClick={() => setQuantity((value) => Math.max(1, value - 1))} disabled={quantity <= 1}>-</Button>
                  <strong>{quantity}</strong>
                  <Button type="button" variant="outline" size="icon-sm" onClick={() => setQuantity((value) => Math.min(item.stock, value + 1))} disabled={quantity >= item.stock}>+</Button>
                </div>
              </div>
              <div className="checkout-total"><span>Total</span><strong>{formatRupiah(item.price * quantity)}</strong></div>
              <div className="checkout-methods">
                <p><strong>Metode pembayaran</strong><br />Bayar di tempat</p>
                <p><strong>Metode pengambilan</strong><br />Ambil di workshop Technopark Bojonggede</p>
              </div>
            </aside>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
