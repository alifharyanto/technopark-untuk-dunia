"use client";

import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { RefreshCw } from "lucide-react";
import { DownloadQrButton } from "@/components/qr-actions";
import { Footer, Header } from "@/components/site";
import { Container, StatusBadge } from "@/components/public-ui";
import { fetchPublicCatalogOrder } from "@/lib/api";
import { formatRupiah, type CatalogOrder } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/stepper";

export default function CatalogOrderReceiptPage() {
  return (
    <Suspense fallback={<><Header pathname="/katalog" /><main id="main-content" className="site-main"><Container><p role="status">Memuat pesanan...</p></Container></main><Footer /></>}>
      <CatalogOrderReceiptContent />
    </Suspense>
  );
}

function CatalogOrderReceiptContent() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);
  const origin = useSyncExternalStore(() => () => {}, () => window.location.origin, () => "");
  const [order, setOrder] = useState<CatalogOrder | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchPublicCatalogOrder(code).then(setOrder).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Pesanan gagal dimuat."));
  }, [code]);

  return (
    <>
      <Header pathname="/katalog" />
      <main id="main-content" className="site-main">
        <Container className="order-receipt-page">
          {!order ? (
            <section className="site-error-state"><h1>{error || "Memuat pesanan..."}</h1></section>
          ) : (
            <>
              <section className="order-receipt-heading">
                <span>Pesanan tercatat</span>
                <h1>Pesanan berhasil dibuat.</h1>
                <StatusBadge status={order.status} />
                <Button type="button" variant="outline" size="sm" disabled={refreshing} onClick={async () => { setRefreshing(true); setError(""); try { setOrder(await fetchPublicCatalogOrder(code)); } catch (reason) { setError(reason instanceof Error ? reason.message : "Status pesanan gagal diperbarui."); } finally { setRefreshing(false); } }}><RefreshCw size={14} />{refreshing ? "Memuat..." : "Perbarui status"}</Button>
                {error && <p className="booking-refresh-error" role="alert">{error}</p>}
              </section>
              {order.status === "Dibatalkan" ? <p className="order-cancelled-note" role="status">Pesanan ini telah dibatalkan.</p> : <section className="order-progress" aria-label="Tahapan status pesanan"><Stepper label="Tahapan status pesanan" currentStep={order.status === "Selesai" ? 3 : order.status === "Diproses" ? 2 : 1} steps={[{ label: "Pesanan diterima" }, { label: "Sedang diproses" }, { label: "Siap diambil" }]} /></section>}
              <section className="order-receipt-layout">
                <div className="order-receipt-summary">
                  <code>{order.code}</code>
                  <h2>{order.itemName}</h2>
                  <dl>
                    <div><dt>Jumlah</dt><dd>{order.quantity}</dd></div>
                    <div><dt>Total</dt><dd>{formatRupiah(order.totalPrice)}</dd></div>
                    <div><dt>Pembayaran</dt><dd>Bayar di tempat</dd></div>
                  </dl>
                </div>
                <div className="order-receipt-qr">
                  <div className="qr-box">
                    {origin && <QRCodeSVG id={`qr-svg-${order.code}`} value={`${origin}/admin/page/order/${encodeURIComponent(order.code)}/detail`} size={224} level="H" includeMargin />}
                  </div>
                  <strong>QR untuk staf</strong>
                  <span>Simpan atau tunjukkan QR ini saat mengambil pesanan.</span>
                  <DownloadQrButton code={order.code} />
                </div>
              </section>
            </>
          )}
        </Container>
      </main>
      <Footer />
    </>
  );
}
