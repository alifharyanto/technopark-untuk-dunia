import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { findCatalogOrder } from "@/lib/db";
import { formatRupiah } from "@/lib/data";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "@/lib/admin-auth";

type PageProps = { params: Promise<{ code: string }> };

export default function AdminCatalogOrderDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<main className="admin-order-detail"><section role="status"><h1>Memuat pesanan...</h1></section></main>}>
      <AdminCatalogOrderGate params={params} />
    </Suspense>
  );
}

async function AdminCatalogOrderGate({ params }: PageProps) {
  await connection();
  const cookieStore = await cookies();
  const { code } = await params;
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    redirect(`/admin/login?next=${encodeURIComponent(`/admin/page/order/${code}/detail`)}`);
  }
  const order = await findCatalogOrder(code);
  if (!order) {
    return <main className="admin-order-detail"><section role="alert"><h1>Pesanan tidak ditemukan</h1></section></main>;
  }
  return (
    <main className="admin-order-detail">
      <section>
        <span>Pesanan katalog</span>
        <h1>{order.itemName}</h1>
        <code>{order.code}</code>
        <dl>
          <div><dt>Pelanggan</dt><dd>{order.name}</dd></div>
          <div><dt>Telepon</dt><dd>{order.phone}</dd></div>
          <div><dt>Alamat</dt><dd>{order.address}</dd></div>
          <div><dt>Jumlah</dt><dd>{order.quantity}</dd></div>
          <div><dt>Total</dt><dd>{formatRupiah(order.totalPrice)}</dd></div>
          <div><dt>Pembayaran</dt><dd>{order.paymentMethod}</dd></div>
          <div><dt>Status</dt><dd>{order.status}</dd></div>
          <div><dt>Waktu pemesanan</dt><dd>{new Date(order.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</dd></div>
          <div><dt>Alamat IP</dt><dd><code>{order.ipAddress}</code></dd></div>
          <div><dt>Peramban</dt><dd>{order.userAgent || "Tidak tersedia"}</dd></div>
          <div><dt>Catatan</dt><dd>{order.note || "Tidak ada catatan"}</dd></div>
        </dl>
      </section>
    </main>
  );
}
