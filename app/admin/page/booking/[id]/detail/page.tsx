import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminBookingDetail } from "@/components/admin-booking-detail";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "@/lib/admin-auth";

type PageProps = { params: Promise<{ id: string }> };

export default function AdminBookingDetailPage({ params }: PageProps) {
  return <Suspense fallback={<main id="main-content" className="admin-detail-page">Memuat detail booking...</main>}><AdminBookingGate params={params} /></Suspense>;
}

async function AdminBookingGate({ params }: PageProps) {
  await connection();
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    const { id } = await params;
    redirect(`/admin/login?next=${encodeURIComponent(`/admin/page/booking/${id}/detail`)}`);
  }
  const { id } = await params;
  return <AdminBookingDetail bookingCode={id} />;
}
