import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays, ShoppingBag } from "lucide-react";
import { findCatalogOrder } from "@/lib/db";
import { formatRupiah } from "@/lib/data";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "@/lib/admin-auth";
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin-ui";
import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";

type PageProps = { params: Promise<{ code: string }> };

export default function AdminCatalogOrderDetailPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="admin-detail-page">
          <section className="admin-panel admin-detail-panel">
            <div className="admin-detail-loading">
              <Skeleton />
              <Skeleton />
              <Skeleton />
            </div>
          </section>
        </main>
      }
    >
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
    return (
      <main className="admin-detail-page">
        <Link href="/admin?view=orders" className="back-link">
          <ArrowLeft size={15} /> Kembali ke daftar pesanan
        </Link>
        <section className="admin-panel admin-detail-panel">
          <EmptyState
            icon={<ShoppingBag size={20} />}
            title="Pesanan tidak ditemukan"
            description="Kode pesanan tidak terdaftar atau telah dihapus."
            action={<ButtonLink href="/admin?view=orders" className="button button-outline">Kembali ke dashboard</ButtonLink>}
          />
        </section>
      </main>
    );
  }
  return (
    <main className="admin-detail-page">
      <Link href="/admin?view=orders" className="back-link">
        <ArrowLeft size={15} /> Kembali ke daftar pesanan
      </Link>
      <PageHeader
        breadcrumb="Pesanan"
        title={order.itemName}
        description={<>Kode pesanan <code className="admin-mono-value">{order.code}</code></>}
        actions={<StatusBadge status={order.status} />}
      />
      <section className="admin-panel admin-detail-panel">
        <div className="admin-panel-head">
          <div>
            <span className="admin-kicker">INFORMASI PESANAN</span>
            <h2>Detail pesanan katalog</h2>
          </div>
        </div>
        <div className="staff-details-grid">
          <div><span>PELANGGAN</span><strong>{order.name}</strong></div>
          <div><span>NOMOR TELEPON</span><strong>{order.phone}</strong></div>
          <div><span>JUMLAH</span><strong>{order.quantity} item</strong></div>
          <div><span>TOTAL PEMBAYARAN</span><strong>{formatRupiah(order.totalPrice)}</strong></div>
          <div><span>METODE PEMBAYARAN</span><strong>{order.paymentMethod}</strong></div>
          <div><span>WAKTU PEMESANAN</span><strong><CalendarDays size={14} />{new Date(order.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</strong></div>
          <div className="staff-problem"><span>ALAMAT / LOKASI AMBIL</span><p>{order.address}</p></div>
          <div className="staff-problem"><span>CATATAN PESANAN</span><p>{order.note || "Tidak ada catatan tambahan."}</p></div>
          <div><span>ALAMAT IP</span><p><code className="admin-mono-value">{order.ipAddress}</code></p></div>
          <div><span>PERAMBAN</span><p><small>{order.userAgent || "Tidak tersedia"}</small></p></div>
        </div>
      </section>
    </main>
  );
}
