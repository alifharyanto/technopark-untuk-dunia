import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AdminDashboard from "@/components/admin-dashboard";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "@/lib/admin-auth";

export default function AdminPage() {
  return <Suspense fallback={<main className="admin-login-page">Memuat dashboard...</main>}><AdminGate /></Suspense>;
}

async function AdminGate() {
  await connection();
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    redirect("/admin/login");
  }
  return <AdminDashboard />;
}
