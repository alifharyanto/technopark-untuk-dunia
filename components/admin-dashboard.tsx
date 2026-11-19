"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, ChevronDown, ChevronRight, ClipboardList, Cpu, LayoutDashboard, LogOut, Mail, Package, Plus, Search, ShieldCheck, ScanQrCode, Wrench, X } from "lucide-react";
import { type Booking, type CatalogItem, type ContactMessage } from "@/lib/data";
import { addCatalogItem, deleteCatalogItem as removeCatalogItem, editBookingStatus, editCatalogItem, fetchAdminLoginHistory, fetchBookings, fetchCatalog, fetchContactMessages, type AdminLoginHistory } from "@/lib/api";
import { BookingTable, CatalogEditor, CatalogTable, MetricCards, QuickLinks } from "@/components/admin-widgets";
import { AdminScanner } from "@/components/admin-scanner";

type View = "dashboard" | "bookings" | "catalog" | "contacts" | "scanner" | "history";
type Period = "Harian" | "Bulanan" | "Tahunan";

function isInPeriod(dateValue: string, period: Period, now: Date) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return false;
  if (period === "Tahunan") return date.getFullYear() === now.getFullYear();
  if (period === "Bulanan") return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  return date.toDateString() === now.toDateString();
}

function getDayCount(bookings: Booking[], offset: number, now: Date) {
  const date = new Date(now);
  date.setDate(date.getDate() - offset);
  return bookings.filter((booking) => new Date(booking.createdAt).toDateString() === date.toDateString()).length;
}

function getContactReplyHref(contact: ContactMessage) {
  if (contact.contactMethod === "email") return `mailto:${contact.contactValue}`;
  const phone = contact.contactValue.replace(/\D/g, "");
  const internationalPhone = phone.startsWith("0") ? `62${phone.slice(1)}` : phone;
  return `https://wa.me/${internationalPhone}`;
}

export default function AdminPage() {
  const router = useRouter();
  const [view, setView] = useState<View>("dashboard");
  const [period, setPeriod] = useState<Period>("Bulanan");
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<CatalogItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [loginHistory, setLoginHistory] = useState<AdminLoginHistory[]>([]);
  const [historyError, setHistoryError] = useState("");
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [contactError, setContactError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setCurrentTime(new Date()), 0);
    Promise.all([fetchCatalog(), fetchBookings()])
      .then(([nextCatalog, nextBookings]) => {
        setCatalog(nextCatalog);
        setBookings(nextBookings);
        setLoadError("");
      })
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Data lokal gagal dibaca."));
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleExpiredSession = () => {
      const next = `${window.location.pathname}${window.location.search}`;
      router.replace(`/admin/login?next=${encodeURIComponent(next)}`);
    };
    window.addEventListener("admin-auth-expired", handleExpiredSession);
    return () => window.removeEventListener("admin-auth-expired", handleExpiredSession);
  }, [router]);

  const periodBookings = currentTime ? bookings.filter((booking) => isInPeriod(booking.createdAt, period, currentTime)) : [];
  const openBookings = bookings.filter((booking) => booking.status !== "Selesai");
  const visibleBookings = bookings.filter((booking) => `${booking.code} ${booking.name} ${booking.phone}`.toLowerCase().includes(search.toLowerCase()));
  const chartDays = Array.from({ length: 7 }, (_, index) => 6 - index);
  const maxDaily = Math.max(1, ...chartDays.map((day) => currentTime ? getDayCount(bookings, day, currentTime) : 0));
  const periodLabel = !currentTime ? "Memuat periode" : period === "Harian" ? "Hari ini" : period === "Bulanan" ? currentTime.toLocaleDateString("id-ID", { month: "long", year: "numeric" }) : String(currentTime.getFullYear());

  async function updateStatus(code: string, status: Booking["status"]) {
    try {
      await editBookingStatus(code, status);
      setBookings((current) => current.map((booking) => booking.code === code ? { ...booking, status } : booking));
    } catch {
      setNotice("Status booking gagal disimpan ke database lokal.");
    }
  }

  async function loadLoginHistory() {
    setHistoryError("");
    try {
      setLoginHistory(await fetchAdminLoginHistory());
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "Riwayat login gagal dimuat.");
    }
  }

  async function loadContactMessages() {
    setContactError("");
    try {
      setContactMessages(await fetchContactMessages());
    } catch (error) {
      setContactError(error instanceof Error ? error.message : "Pesan kontak gagal dimuat.");
    }
  }

  async function logout() {
    try {
      const response = await fetch("/api/v1/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sesi gagal ditutup.");
      router.push("/admin/login");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Logout gagal.");
    }
  }

  async function handleDeleteCatalogItem(id: string) {
    if (!window.confirm("Hapus item ini dari katalog?")) return;
    try {
      await removeCatalogItem(id);
      setCatalog((current) => current.filter((item) => item.id !== id));
      setNotice("Item katalog berhasil dihapus.");
    } catch {
      setNotice("Perubahan katalog gagal disimpan ke database lokal.");
    }
  }

  async function submitCatalogItem(data: FormData) {
    const name = String(data.get("name") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    const image = data.get("image");
    const price = Number(data.get("price"));
    const category = String(data.get("category")) as CatalogItem["category"];
    const emptyImageSelection = typeof File !== "undefined" && image instanceof File && image.size === 0;
    if (!name || !description || !Number.isSafeInteger(price) || price < 0 || !["Produk", "Layanan"].includes(category)
      || (image !== null && !emptyImageSelection && !(image instanceof File)) || (!editing && (!(image instanceof File) || image.size === 0))) {
      setNotice("Periksa kembali nama, deskripsi, gambar, kategori, dan harga.");
      return;
    }
    try {
      data.set("name", name);
      data.set("description", description);
      data.set("price", String(price));
      data.set("category", category);
      if (editing) {
        const result = await editCatalogItem(editing.id, data);
        setCatalog((current) => current.map((existing) => existing.id === editing.id ? result.item : existing));
      } else {
        const created = await addCatalogItem(data);
        setCatalog((current) => [created, ...current]);
      }
      setEditing(null);
      setFormOpen(false);
      setNotice(editing ? "Item katalog diperbarui." : "Item baru ditambahkan.");
    } catch {
      setNotice("Perubahan katalog gagal disimpan ke database lokal.");
    }
  }

  function openEditor(item?: CatalogItem) {
    setEditing(item ?? null);
    setFormOpen(true);
    setNotice("");
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand admin-brand" href="/"><span className="brand-mark"><Cpu size={18} /></span><span>UNTUK<span className="brand-light">DUNIA</span></span></Link>
        <div className="workspace-label">WORKSPACE<span>ADMINISTRATOR</span></div>
        <nav className="admin-nav" aria-label="Navigasi dashboard">
          <button className={view === "dashboard" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setView("dashboard")}><LayoutDashboard size={17} />Dashboard</button>
          <button className={view === "bookings" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setView("bookings")}><ClipboardList size={17} />Booking<span className="nav-count">{openBookings.length}</span></button>
          <button className={view === "catalog" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setView("catalog")}><Package size={17} />Katalog</button>
          <button className={view === "contacts" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => { setView("contacts"); void loadContactMessages(); }}><Mail size={17} />Pesan kontak<span className="nav-count">{contactMessages.length}</span></button>
          <button className={view === "scanner" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setView("scanner")}><ScanQrCode size={17} />Scan QR</button>
          <button className={view === "history" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => { setView("history"); void loadLoginHistory(); }}><ShieldCheck size={17} />Riwayat login</button>
        </nav>
        <div className="sidebar-bottom">
          <Link className="admin-nav-item" href="/booking"><Wrench size={17} />Buat booking</Link>
          <div className="admin-user"><span className="user-avatar">UD</span><span><strong>Admin Untuk Dunia</strong><small>Administrator</small></span><ChevronDown size={14} /></div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar"><div><span className="admin-breadcrumb">Workspace</span><ChevronRight size={14} /><strong>{view === "dashboard" ? "Dashboard" : view === "bookings" ? "Booking" : view === "catalog" ? "Katalog" : view === "contacts" ? "Pesan kontak" : view === "scanner" ? "Scan QR" : "Riwayat login"}</strong></div><div className="topbar-actions"><span className="admin-live"><i /> Sistem aktif</span><button type="button" className="logout-button" onClick={logout} aria-label="Keluar dari dashboard"><LogOut size={17} /></button></div></header>
        <div className="admin-content">
          {loadError && <div className="admin-notice error-notice" role="alert">{loadError}</div>}
          {notice && <div className="admin-notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Tutup notifikasi"><X size={15} /></button></div>}

          {view === "dashboard" && (
            <>
              <div className="admin-page-heading"><div><span className="admin-kicker">RINGKASAN OPERASIONAL</span><h1>Dashboard</h1><p>Pantau booking dan aktivitas layanan Untuk Dunia.</p></div><div className="period-control"><CalendarDays size={16} /><select value={period} onChange={(event) => setPeriod(event.target.value as Period)} aria-label="Periode ringkasan"><option>Harian</option><option>Bulanan</option><option>Tahunan</option></select><ChevronDown size={14} /></div></div>
              <div className="dashboard-context"><span><i /> PERIODE BERJALAN</span><strong>{periodLabel}</strong></div>
              <MetricCards bookings={bookings} openBookings={openBookings.length} catalogCount={catalog.length} period={period} periodBookings={periodBookings.length} completedBookings={currentTime ? bookings.filter((booking) => booking.status === "Selesai" && isInPeriod(booking.createdAt, period, currentTime)).length : 0} />

              <div className="dashboard-grid">
                <section className="admin-panel chart-panel">
                  <div className="admin-panel-head"><div><span className="admin-kicker">AKTIVITAS</span><h2>Booking 7 hari terakhir</h2></div><span className="subtle-chip">HARIAN</span></div>
                  <div className="chart-area">
                    {chartDays.map((offset) => {
                      const count = currentTime ? getDayCount(bookings, offset, currentTime) : 0;
                      const date = currentTime ? new Date(currentTime) : null;
                      date?.setDate(date.getDate() - offset);
                      return <div className="chart-column" key={offset}><span className="chart-value">{count || ""}</span><div className="chart-track"><i style={{ height: `${count ? Math.max(10, (count / maxDaily) * 100) : 3}%` }} /></div><span className="chart-day">{date?.toLocaleDateString("id-ID", { weekday: "short" }) ?? "–"}</span></div>;
                    })}
                  </div>
                  <div className="chart-footnote"><span><i /> Permintaan booking</span><strong>{bookings.length} total booking</strong></div>
                </section>
                <QuickLinks pendingCount={openBookings.length} onBookings={() => setView("bookings")} onAddCatalog={() => { setView("catalog"); openEditor(); }} />
              </div>

              <section className="admin-panel recent-panel">
                <div className="admin-panel-head"><div><span className="admin-kicker">AKTIVITAS TERBARU</span><h2>Booking terbaru</h2></div><button className="admin-text-button" onClick={() => setView("bookings")}>Semua booking <ArrowUpRight size={14} /></button></div>
                <BookingTable bookings={bookings.slice(0, 5)} onStatusChange={updateStatus} />
              </section>
            </>
          )}

          {view === "bookings" && (
            <>
              <div className="admin-page-heading"><div><span className="admin-kicker">PERMINTAAN PELANGGAN</span><h1>Booking service</h1><p>Lihat detail masalah dan perbarui status penanganan.</p></div><Link href="/booking" className="button button-dark"><Plus size={16} /> Buat booking</Link></div>
              <section className="admin-panel full-panel">
                <div className="admin-panel-head"><div><span className="admin-kicker">SEMUA PERMINTAAN</span><h2>{visibleBookings.length} booking</h2></div><label className="admin-search"><Search size={16} /><input placeholder="Cari nama, telepon, atau kode..." value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
                <BookingTable bookings={visibleBookings} onStatusChange={updateStatus} />
              </section>
            </>
          )}

          {view === "catalog" && (
            <>
              <div className="admin-page-heading"><div><span className="admin-kicker">CONTENT MANAGEMENT</span><h1>Kelola katalog</h1><p>Perbarui produk dan layanan yang tampil di website.</p></div><button className="button button-dark" onClick={() => openEditor()}><Plus size={16} /> Tambah item</button></div>
              {formOpen && <CatalogEditor key={editing?.id ?? "new-item"} item={editing} onSave={submitCatalogItem} onCancel={() => { setFormOpen(false); setEditing(null); }} />}
              <section className="admin-panel full-panel">
                <div className="admin-panel-head"><div><span className="admin-kicker">KATALOG AKTIF</span><h2>{catalog.length} item</h2></div><span className="subtle-chip">TAMPIL DI WEBSITE</span></div>
                <CatalogTable catalog={catalog} onEdit={openEditor} onDelete={handleDeleteCatalogItem} />
              </section>
            </>
          )}
          {view === "contacts" && (
            <>
              <div className="admin-page-heading">
                <div><span className="admin-kicker">PESAN DARI WEBSITE</span><h1>Pesan kontak</h1><p>Pesan terbaru yang dikirim melalui form kontak Untuk Dunia.</p></div>
                <button className="button button-outline" onClick={() => void loadContactMessages()}>Muat ulang</button>
              </div>
              {contactError && <div className="admin-notice error-notice" role="alert">{contactError}</div>}
              <section className="admin-panel full-panel">
                <div className="admin-panel-head"><div><span className="admin-kicker">INBOX</span><h2>{contactMessages.length} pesan terbaru</h2></div></div>
                <div className="table-scroll">
                  <table className="admin-table contact-messages-table">
                    <thead><tr><th>WAKTU</th><th>NAMA</th><th>KONTAK BALASAN</th><th>PESAN</th><th>AKSI</th></tr></thead>
                    <tbody>
                      {contactMessages.map((contact) => (
                        <tr key={contact.id}>
                          <td className="date-cell">{new Date(contact.createdAt).toLocaleString("id-ID")}</td>
                          <td>{contact.name}</td>
                          <td><span className="contact-channel-label">{contact.contactMethod === "email" ? "Email" : "WhatsApp"}</span><br />{contact.contactValue}</td>
                          <td className="contact-message-cell">{contact.message}</td>
                          <td><a className="contact-reply-link" href={getContactReplyHref(contact)} target={contact.contactMethod === "whatsapp" ? "_blank" : undefined} rel={contact.contactMethod === "whatsapp" ? "noreferrer" : undefined}>Balas <ArrowUpRight size={13} /></a></td>
                        </tr>
                      ))}
                      {!contactMessages.length && <tr><td className="table-empty" colSpan={5}>Belum ada pesan kontak.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
          {view === "scanner" && (
            <>
              <div className="admin-page-heading"><div><span className="admin-kicker">VERIFIKASI BOOKING</span><h1>Scan QR booking</h1><p>Arahkan kamera ke QR pelanggan untuk membuka detail booking internal.</p></div></div>
              <AdminScanner />
            </>
          )}
          {view === "history" && (
            <>
              <div className="admin-page-heading"><div><span className="admin-kicker">KEAMANAN AKUN</span><h1>Riwayat login admin</h1><p>Aktivitas login tercatat beserta alamat IP dan informasi browser.</p></div><button className="button button-outline" onClick={() => void loadLoginHistory()}>Muat ulang</button></div>
              {historyError && <div className="admin-notice error-notice" role="alert">{historyError}</div>}
              <section className="admin-panel full-panel">
                <div className="admin-panel-head"><div><span className="admin-kicker">AKTIVITAS TERBARU</span><h2>{loginHistory.length} percobaan login</h2></div></div>
                <div className="table-scroll"><table className="admin-table"><thead><tr><th>WAKTU</th><th>USERNAME</th><th>ALAMAT IP</th><th>STATUS</th><th>PERANGKAT</th></tr></thead><tbody>
                  {loginHistory.map((entry) => <tr key={entry.id}><td className="date-cell">{new Date(entry.createdAt).toLocaleString("id-ID")}</td><td>{entry.username || "—"}</td><td><code>{entry.ipAddress}</code></td><td><span className={entry.success ? "login-success" : "login-failed"}>{entry.success ? "Berhasil" : "Gagal"}</span></td><td className="login-agent">{entry.userAgent || "Tidak tersedia"}</td></tr>)}
                  {!loginHistory.length && <tr><td className="table-empty" colSpan={5}>Belum ada riwayat login.</td></tr>}
                </tbody></table></div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
