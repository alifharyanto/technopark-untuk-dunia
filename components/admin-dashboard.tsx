"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, ExternalLink, Lock, Mail, Package, Paperclip, Pencil, Plus, ScanQrCode, Search, ShieldCheck, ShoppingBag, Wallet, Wrench, X } from "lucide-react";
import type { Booking, CatalogItem, CatalogOrder, ContactMessage, FinanceLedger, FinanceTransaction } from "@/lib/data";
import { addCatalogItem, addFinanceTransaction, deleteCatalogItem as removeCatalogItem, editBookingStatus, editCatalogItem, editCatalogOrderStatus, fetchAdminLoginHistory, fetchBookings, fetchCatalog, fetchCatalogOrders, fetchContactMessages, fetchFinanceLedger, type AdminLoginHistory } from "@/lib/api";
import { BookingTable, CatalogEditor, CatalogTable, OrderTable, PrintingTable, QuickLinks } from "@/components/admin-widgets";
import { AdminScanner } from "@/components/admin-scanner";
import { AdminToolsGenerator } from "@/components/admin-tools-generator";
import { AdminKaryaManager } from "@/components/admin-karya";
import { AdminReports } from "@/components/admin-reports";
import { EditFinanceDialog } from "@/components/edit-finance-dialog";
import { AdminServiceReports } from "@/components/admin-service-reports";
import { AdminAccountsView } from "@/components/admin-accounts";
import { AdminSettingsAccountView } from "@/components/admin-settings-account";
import { AdminPetugasView } from "@/components/admin-petugas";
import { AdminRatingsView } from "@/components/admin-ratings";
import { AdminDatabaseView } from "@/components/admin-database";
import { AppSidebar, ChartCard, type ChartPoint, DataTable, EmptyState, PageHeader, StatCard, StatusBadge, type AdminUserData, type AdminView } from "@/components/admin-ui";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Period = "Harian" | "Bulanan" | "Tahunan";
type ChartRange = "Harian" | "Mingguan";
type BookingStatusFilter = "Semua" | Booking["status"];
type OrderStatusFilter = "Semua" | CatalogOrder["status"];

function formatFinancialAmount(amount: number | string | bigint) {
  const value = typeof amount === "bigint" ? amount : BigInt(amount);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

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

function getBookingChartData(bookings: Booking[], range: ChartRange, now: Date): ChartPoint[] {
  if (range === "Harian") {
    return Array.from({ length: 7 }, (_, index) => {
      const offset = 6 - index;
      const date = new Date(now);
      date.setDate(date.getDate() - offset);
      return {
        label: date.toLocaleDateString("id-ID", { weekday: "short" }),
        bookings: getDayCount(bookings, offset, now),
        highlight: offset === 0,
      };
    });
  }
  return Array.from({ length: 4 }, (_, index) => {
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    end.setDate(end.getDate() - (3 - index) * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    const count = bookings.filter((booking) => {
      const created = new Date(booking.createdAt);
      return !Number.isNaN(created.getTime()) && created >= start && created <= end;
    }).length;
    return { label: `Minggu ${index + 1}`, bookings: count, highlight: index === 3 };
  });
}

function isWithinDateRange(value: string, startDate: string, endDate: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const start = startDate ? new Date(`${startDate}T00:00:00`) : null;
  const end = endDate ? new Date(`${endDate}T23:59:59.999`) : null;
  return (!start || date >= start) && (!end || date <= end);
}

function formatRelativeTime(value: string) {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  if (!Number.isFinite(seconds)) return "Waktu tidak tersedia";
  const formatter = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });
  if (Math.abs(seconds) < 60) return formatter.format(seconds, "second");
  if (Math.abs(seconds) < 3600) return formatter.format(Math.round(seconds / 60), "minute");
  if (Math.abs(seconds) < 86400) return formatter.format(Math.round(seconds / 3600), "hour");
  return formatter.format(Math.round(seconds / 86400), "day");
}

function getAdminGreeting(date: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    hourCycle: "h23",
  }).format(date));
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function getDeviceLabel(userAgent: string) {
  if (/android|iphone|ipad|mobile/i.test(userAgent)) return "Ponsel atau tablet";
  if (/windows/i.test(userAgent)) return "Windows";
  if (/macintosh|mac os/i.test(userAgent)) return "macOS";
  if (/linux/i.test(userAgent)) return "Linux";
  return userAgent ? "Peramban lain" : "Tidak tersedia";
}

function getContactReplyHref(contact: ContactMessage) {
  if (contact.contactMethod === "email") return `mailto:${contact.contactValue}`;
  const phone = contact.contactValue.replace(/\D/g, "");
  const internationalPhone = phone.startsWith("0") ? `62${phone.slice(1)}` : phone;
  return `https://wa.me/${internationalPhone}`;
}

function TableSkeletonRows({ columns, rows = 4 }: { columns: number; rows?: number }) {
  return (
    <TableBody>
      {Array.from({ length: rows }, (_, row) => (
        <TableRow key={row}>
          {Array.from({ length: columns }, (_, column) => (
            <TableCell key={column}><Skeleton className="admin-table-skeleton" /></TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  );
}

const viewTitles: Record<AdminView, string> = {
  dashboard: "Dashboard",
  catalog: "Katalog",
  works: "Karya",
  bookings: "Booking",
  printing: "Printing",
  orders: "Pesanan",
  "booking-reports": "Laporan booking",
  "order-reports": "Laporan pesanan",
  finance: "Keuangan",
  reports: "Laporan",
  petugas: "Absensi Petugas",
  "petugas-rekap": "Rekap & Laporan",
  "petugas-income": "Income Petugas",
  "petugas-reports": "Laporan Absensi",
  contacts: "Pesan kontak",
  ratings: "Kelola Rating",
  scanner: "Scan QR",
  "tools-generator": "Generator QR & PDF",
  history: "Riwayat login",
  "settings-account": "Pengaturan Akun",
  accounts: "Konfigurasi Admin",
  database: "Database & SQL",
};

export default function AdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AdminUserData | null>(null);
  const [view, setView] = useState<AdminView>("dashboard");
  const [period, setPeriod] = useState<Period>("Bulanan");
  const [chartRange, setChartRange] = useState<ChartRange>("Harian");
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [catalogOrders, setCatalogOrders] = useState<CatalogOrder[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatusFilter>("Semua");
  const [bookingStartDate, setBookingStartDate] = useState("");
  const [bookingEndDate, setBookingEndDate] = useState("");
  const [printingSearch, setPrintingSearch] = useState("");
  const [printingStatusFilter, setPrintingStatusFilter] = useState<BookingStatusFilter>("Semua");
  const [printingStartDate, setPrintingStartDate] = useState("");
  const [printingEndDate, setPrintingEndDate] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatusFilter>("Semua");
  const [orderStartDate, setOrderStartDate] = useState("");
  const [orderEndDate, setOrderEndDate] = useState("");
  const [editing, setEditing] = useState<CatalogItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [loginHistory, setLoginHistory] = useState<AdminLoginHistory[]>([]);
  const [historyError, setHistoryError] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [contactError, setContactError] = useState("");
  const [selectedContactId, setSelectedContactId] = useState<number | null>(null);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [financeLedger, setFinanceLedger] = useState<FinanceLedger>({ transactions: [], incomeTotal: "0", expenseTotal: "0" });
  const [financeError, setFinanceError] = useState("");
  const [financeSaving, setFinanceSaving] = useState(false);
  const [financeLoading, setFinanceLoading] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<FinanceTransaction | null>(null);
  const [incomePeriodTarget, setIncomePeriodTarget] = useState<{ start: string; end: string } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setCurrentTime(new Date()), 0);
    const clock = window.setInterval(() => setCurrentTime(new Date()), 1_000);
    Promise.all([fetchCatalog(), fetchBookings(), fetchCatalogOrders()])
      .then(([nextCatalog, nextBookings, nextOrders]) => {
        setCatalog(nextCatalog);
        setBookings(nextBookings);
        setCatalogOrders(nextOrders);
        setLoadError("");
      })
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Data lokal gagal dibaca."))
      .finally(() => setDashboardLoading(false));
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(clock);
    };
  }, []);

  const loadCurrentUser = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/auth/me");
      if (res.status === 401 || res.status === 403) {
        router.replace("/admin/login");
        return;
      }
      const data = await res.json();
      if (data.user) {
        setCurrentUser(data.user);
        if (data.user.role === "admin_tefa" && data.user.permissions?.length > 0) {
          const isPetugasSubView = view === "petugas-rekap" || view === "petugas-income" || view === "petugas-reports";
          const allowed = data.user.permissions.includes(view) || (isPetugasSubView && data.user.permissions.includes("petugas"));
          if (!allowed) {
            setView(data.user.permissions[0] as AdminView);
          }
        }
      }
    } catch (err) {
      console.error("Gagal memeriksa sesi pengguna admin:", err);
    }
  }, [router, view]);

  useEffect(() => {
    void loadCurrentUser();
  }, [loadCurrentUser]);

  useEffect(() => {
    const handleExpiredSession = () => {
      const next = `${window.location.pathname}${window.location.search}`;
      router.replace(`/admin/login?next=${encodeURIComponent(next)}`);
    };
    window.addEventListener("admin-auth-expired", handleExpiredSession);
    return () => window.removeEventListener("admin-auth-expired", handleExpiredSession);
  }, [router]);

  const generalBookings = bookings.filter((booking) => booking.serviceType !== "printing");
  const printingBookings = bookings.filter((booking) => booking.serviceType === "printing");

  const periodBookings = currentTime ? generalBookings.filter((booking) => isInPeriod(booking.createdAt, period, currentTime)) : [];
  const openBookings = generalBookings.filter((booking) => booking.status !== "Selesai" && booking.status !== "Dibatalkan");
  const openPrintings = printingBookings.filter((booking) => booking.status !== "Selesai" && booking.status !== "Dibatalkan");
  const openOrders = catalogOrders.filter((order) => order.status !== "Selesai" && order.status !== "Dibatalkan");
  const visibleBookings = generalBookings.filter((booking) => {
    const matchesSearch = `${booking.code} ${booking.name} ${booking.phone}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = bookingStatusFilter === "Semua" || booking.status === bookingStatusFilter;
    const matchesDate = (!bookingStartDate && !bookingEndDate) || isWithinDateRange(booking.createdAt, bookingStartDate, bookingEndDate);
    return matchesSearch && matchesStatus && matchesDate;
  });
  const visiblePrintings = printingBookings.filter((booking) => {
    const matchesSearch = `${booking.code} ${booking.name} ${booking.whatsapp || ""} ${booking.phone || ""} ${booking.className || ""} ${booking.major || ""}`.toLowerCase().includes(printingSearch.toLowerCase());
    const matchesStatus = printingStatusFilter === "Semua" || booking.status === printingStatusFilter;
    const matchesDate = (!printingStartDate && !printingEndDate) || isWithinDateRange(booking.createdAt, printingStartDate, printingEndDate);
    return matchesSearch && matchesStatus && matchesDate;
  });
  const visibleOrders = catalogOrders.filter((order) => {
    const matchesSearch = `${order.code} ${order.name} ${order.phone} ${order.itemName}`.toLowerCase().includes(orderSearch.toLowerCase());
    const matchesStatus = orderStatusFilter === "Semua" || order.status === orderStatusFilter;
    const matchesDate = (!orderStartDate && !orderEndDate) || isWithinDateRange(order.createdAt, orderStartDate, orderEndDate);
    return matchesSearch && matchesStatus && matchesDate;
  });
  const bookingChartData = currentTime && bookings.length ? getBookingChartData(bookings, chartRange, currentTime) : [];
  const todayFinanceTransactions = currentTime
    ? financeLedger.transactions.filter((transaction) => new Date(transaction.createdAt).toDateString() === currentTime.toDateString())
    : [];
  const todayIncomeTotal = todayFinanceTransactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + BigInt(transaction.amount), BigInt(0));
  const todayExpenseTotal = todayFinanceTransactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + BigInt(transaction.amount), BigInt(0));
  const selectedContact = contactMessages.find((message) => message.id === selectedContactId) ?? null;
  const periodLabel = !currentTime ? "Memuat periode" : period === "Harian" ? "Hari ini" : period === "Bulanan" ? currentTime.toLocaleDateString("id-ID", { month: "long", year: "numeric" }) : String(currentTime.getFullYear());

  async function updateStatus(code: string, status: Booking["status"], cancellationReason?: string) {
    try {
      await editBookingStatus(code, status, cancellationReason);
      setBookings((current) =>
        current.map((booking) =>
          booking.code === code
            ? { ...booking, status, ...(cancellationReason ? { cancellationReason } : {}) }
            : booking
        )
      );
    } catch {
      setNotice("Status booking gagal disimpan ke database lokal.");
    }
  }

  async function updateCatalogOrderStatus(code: string, status: CatalogOrder["status"]) {
    try {
      await editCatalogOrderStatus(code, status);
      setCatalogOrders((current) => current.map((order) => order.code === code ? { ...order, status } : order));
    } catch {
      setNotice("Status pesanan gagal disimpan.");
    }
  }

  function updateBookingCustomerInList(updatedBooking: Booking) {
    setBookings((current) => current.map((booking) => booking.code === updatedBooking.code ? updatedBooking : booking));
  }

  async function loadLoginHistory() {
    setHistoryError("");
    setHistoryLoading(true);
    try {
      setLoginHistory(await fetchAdminLoginHistory());
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "Riwayat login gagal dimuat.");
    } finally {
      setHistoryLoading(false);
    }
  }

  async function loadContactMessages() {
    setContactError("");
    setContactsLoading(true);
    try {
      const messages = await fetchContactMessages();
      setContactMessages(messages);
      setSelectedContactId((current) => current && messages.some((message) => message.id === current) ? current : messages[0]?.id ?? null);
    } catch (error) {
      setContactError(error instanceof Error ? error.message : "Pesan kontak gagal dimuat.");
    } finally {
      setContactsLoading(false);
    }
  }

  const loadFinanceLedger = useCallback(async () => {
    setFinanceError("");
    setFinanceLoading(true);
    try {
      setFinanceLedger(await fetchFinanceLedger());
    } catch (error) {
      setFinanceError(error instanceof Error ? error.message : "Data keuangan gagal dimuat.");
    } finally {
      setFinanceLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const currentView = new URLSearchParams(window.location.search).get("view");
      if (["finance", "reports", "works", "bookings", "printing", "orders", "booking-reports", "order-reports", "catalog", "petugas", "petugas-rekap", "petugas-income", "petugas-reports", "scanner", "tools-generator", "history", "contacts", "ratings", "settings-account", "accounts", "database"].includes(currentView ?? "")) setView(currentView as AdminView);
      if (currentView === "finance") void loadFinanceLedger();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadFinanceLedger]);

  async function submitFinanceTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const type = formData.get("type");
    const amountValue = String(formData.get("amount") ?? "");
    const amount = Number(amountValue);
    const description = String(formData.get("description") ?? "").trim();
    if ((type !== "income" && type !== "expense") || !/^\d{1,16}$/.test(amountValue) || !Number.isSafeInteger(amount) || amount <= 0 || !description) {
      setNotice("Periksa kembali jenis, nominal, dan keterangan transaksi.");
      return;
    }

    setFinanceSaving(true);
    try {
      const transaction = await addFinanceTransaction(formData);
      setFinanceLedger((current) => ({
        transactions: [transaction, ...current.transactions].slice(0, 500),
        incomeTotal: transaction.type === "income"
          ? (BigInt(current.incomeTotal) + BigInt(transaction.amount)).toString()
          : current.incomeTotal,
        expenseTotal: transaction.type === "expense"
          ? (BigInt(current.expenseTotal) + BigInt(transaction.amount)).toString()
          : current.expenseTotal,
      }));
      form.reset();
      setFinanceError("");
      setNotice("Transaksi berhasil dicatat.");
    } catch (error) {
      setFinanceError(error instanceof Error ? error.message : "Transaksi gagal disimpan.");
    } finally {
      setFinanceSaving(false);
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
    const stock = Number(data.get("stock"));
    const category = String(data.get("category")) as CatalogItem["category"];
    const emptyImageSelection = typeof File !== "undefined" && image instanceof File && image.size === 0;
    if (!name || !description || !Number.isSafeInteger(price) || price < 0
      || !Number.isSafeInteger(stock) || stock < 0 || !["Produk", "Layanan"].includes(category)
      || (image !== null && !emptyImageSelection && !(image instanceof File)) || (!editing && (!(image instanceof File) || image.size === 0))) {
      setNotice("Periksa kembali nama, deskripsi, gambar, kategori, harga, dan stok.");
      return;
    }
    try {
      data.set("name", name);
      data.set("description", description);
      data.set("price", String(price));
      data.set("stock", String(stock));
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

  function navigateToView(nextView: AdminView) {
    if ((nextView === "database" || nextView === "accounts") && currentUser && currentUser.role !== "superadmin") {
      return;
    }
    setView(nextView);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (["finance", "reports", "works", "booking-reports", "order-reports", "printing", "tools-generator", "scanner", "petugas", "petugas-rekap", "petugas-income", "petugas-reports", "contacts", "ratings", "settings-account", "accounts"].includes(nextView)) {
        url.searchParams.set("view", nextView);
      } else if (!["booking-reports", "order-reports", "printing", "tools-generator", "scanner", "petugas", "petugas-rekap", "petugas-income", "petugas-reports", "contacts", "ratings", "settings-account", "accounts"].includes(nextView) && url.searchParams.has("view")) {
        for (const key of ["view", "preset", "granularity", "from", "to", "type", "categoryIds"]) url.searchParams.delete(key);
      }
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
    }
    if (nextView === "finance") void loadFinanceLedger();
    if (nextView === "reports") setNotice("");
    if (nextView === "contacts") void loadContactMessages();
    if (nextView === "history") void loadLoginHistory();
  }

  return (
    <div className="admin-shell">
      <AppSidebar
        view={view}
        pendingBookings={openBookings.length}
        pendingPrintings={openPrintings.length}
        pendingOrders={openOrders.length}
        contactCount={contactMessages.length}
        currentUser={currentUser}
        onNavigate={navigateToView}
        onLogout={logout}
      />
      <main id="main-content" className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <span className="admin-topbar-overline">Teaching Factory</span>
            <ChevronRight size={14} className="admin-topbar-crumb-sep" aria-hidden="true" />
            <strong className="admin-topbar-current">{viewTitles[view]}</strong>
          </div>
          <div className="admin-topbar-right">
            <span className="admin-topbar-live-badge" title="Operasional TeFa Gedung Aktif">
              <span className="admin-topbar-live-dot" aria-hidden="true" />
              TeFa Aktif
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="admin-topbar-action-qr"
              onClick={() => navigateToView("scanner")}
              aria-label="Buka pemindai QR"
            >
              <ScanQrCode size={15} />
              <span>Scan QR</span>
            </Button>
            <div className="admin-topbar-greeting" aria-live="polite">
              <strong>
                {getAdminGreeting(currentTime ?? new Date())},{" "}
                {currentUser?.role === "superadmin"
                  ? "Superadmin"
                  : (currentUser?.className ? currentUser.className : currentUser?.username || "Admin")}
              </strong>
              <span>
                {currentTime
                  ? currentTime.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" })
                  : "Memuat tanggal"}
              </span>
              <time dateTime={currentTime?.toISOString()}>
                {currentTime
                  ? currentTime.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
                  : "--:--:--"}
              </time>
            </div>
          </div>
        </header>
        <div className={cn("admin-content", view === "printing" && "admin-content-wide")}>
          {loadError && <Alert variant="destructive" className="admin-notice error-notice"><AlertDescription>{loadError}</AlertDescription></Alert>}
          {notice && <Alert className="admin-notice" role="status"><AlertDescription>{notice}</AlertDescription><Button type="button" variant="ghost" size="icon-sm" onClick={() => setNotice("")} aria-label="Tutup notifikasi"><X size={15} /></Button></Alert>}

          {currentUser &&
            currentUser.role === "admin_tefa" &&
            !(
              currentUser.permissions.includes(view) ||
              ((view === "petugas-rekap" || view === "petugas-income" || view === "petugas-reports") && currentUser.permissions.includes("petugas"))
            ) && (
            <div style={{ padding: "3rem 1.5rem", textAlign: "center", background: "var(--card-bg)", borderRadius: "0.5rem", border: "1px solid var(--border-color)", margin: "1.5rem 0" }}>
              <div style={{ display: "inline-flex", padding: "1rem", borderRadius: "50%", background: "rgba(239, 68, 68, 0.1)", color: "#ef4444", marginBottom: "1rem" }}>
                <Lock size={32} />
              </div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: "0 0 0.5rem" }}>Akses Halaman Dibatasi</h2>
              <p style={{ color: "var(--muted-foreground)", maxWidth: "480px", margin: "0 auto 1.5rem" }}>
                Akun Anda ({currentUser.className ? `Kelas ${currentUser.className}` : currentUser.username}) belum diberikan hak akses untuk membuka halaman <strong>{viewTitles[view]}</strong>. Silakan hubungi Superadmin.
              </p>
              {currentUser.permissions.length > 0 && (
                <Button
                  variant="default"
                  onClick={() => {
                    const allowed = currentUser.permissions[0] as AdminView;
                    if (allowed) navigateToView(allowed);
                  }}
                >
                  Buka Halaman yang Diizinkan
                </Button>
              )}
            </div>
          )}

          {(!currentUser || currentUser.role === "superadmin" || currentUser.permissions.includes(view)) && view === "dashboard" && (
            <>
              <PageHeader
                breadcrumb="Dashboard"
                title="Dashboard"
                description="Pantau permintaan service dan aktivitas Untuk Dunia."
                actions={<div className="period-control"><CalendarDays size={17} aria-hidden="true" /><Select value={period} onValueChange={(value) => { if (value === "Harian" || value === "Bulanan" || value === "Tahunan") setPeriod(value); }}><SelectTrigger className="period-select" aria-label="Periode ringkasan"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Harian">Harian</SelectItem><SelectItem value="Bulanan">Bulanan</SelectItem><SelectItem value="Tahunan">Tahunan</SelectItem></SelectContent></Select></div>}
              />
              {dashboardLoading ? (
                <>
                  <div className="admin-stat-grid">{Array.from({ length: 4 }, (_, index) => <Skeleton className="admin-stat-skeleton" key={index} />)}</div>
                  <div className="dashboard-grid"><Skeleton className="admin-chart-skeleton" /><Skeleton className="admin-quick-skeleton" /></div>
                  <Skeleton className="admin-table-skeleton-panel" />
                </>
              ) : (
                <>
                  <div className="admin-stat-grid">
                    <StatCard label="Booking masuk" value={periodBookings.length} detail={periodLabel} icon={<ClipboardList size={17} />} sparkline={bookingChartData.map((point) => point.bookings ?? 0)} />
                    <StatCard label="Perlu tindakan" value={openBookings.length} detail="Menunggu penyelesaian" icon={<Wrench size={17} />} important />
                    <StatCard label="Produk & layanan" value={catalog.length} detail="Tampil di website" icon={<Package size={17} />} />
                    <StatCard label="Selesai ditangani" value={currentTime ? bookings.filter((booking) => booking.status === "Selesai" && isInPeriod(booking.createdAt, period, currentTime)).length : 0} detail="Pada periode ini" icon={<CheckCircle2 size={17} />} />
                    <StatCard label="Pesanan aktif" value={openOrders.length} detail={`${catalogOrders.length} pesanan tercatat`} icon={<ShoppingBag size={17} />} important />
                  </div>
                  <div className="dashboard-grid">
                    <ChartCard title="Aktivitas booking" total={`${bookings.length} booking tercatat`} data={bookingChartData} range={chartRange} onRangeChange={setChartRange} />
                    <QuickLinks pendingCount={openBookings.length} onBookings={() => setView("bookings")} onAddCatalog={() => { setView("catalog"); openEditor(); }} />
                  </div>
                  <section className="admin-panel recent-panel">
                    <div className="admin-panel-head"><div><h2>Booking terbaru</h2><p>Lima permintaan yang paling baru masuk.</p></div><Button type="button" variant="ghost" className="admin-text-button" onClick={() => setView("bookings")}>Semua booking <ArrowUpRight size={15} /></Button></div>
                    <BookingTable bookings={bookings.slice(0, 5)} onStatusChange={updateStatus} onBookingChange={updateBookingCustomerInList} isLoading={dashboardLoading} />
                  </section>
                  <section className="admin-panel recent-panel">
                    <div className="admin-panel-head"><div><h2>Pesanan terbaru</h2><p>Lima pesanan katalog yang paling baru masuk.</p></div><Button type="button" variant="ghost" className="admin-text-button" onClick={() => setView("orders")}>Semua pesanan <ArrowUpRight size={15} /></Button></div>
                    <OrderTable orders={catalogOrders.slice(0, 5)} onStatusChange={updateCatalogOrderStatus} onOrderChange={(updatedOrder) => setCatalogOrders((current) => current.map((order) => order.code === updatedOrder.code ? updatedOrder : order))} isLoading={dashboardLoading} />
                  </section>
                </>
              )}
            </>
          )}

          {view === "finance" && (
            <>
              <PageHeader
                breadcrumb="Keuangan"
                title={`Pemasukan & Pengeluaran${currentTime ? ` ${currentTime.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` : ""}`}
                description="Catat dan pantau transaksi untuk hari ini."
              />
              {financeError && <Alert variant="destructive" className="admin-notice error-notice"><AlertDescription>{financeError}</AlertDescription></Alert>}
              <div className="finance-stat-grid">
                <StatCard label="Total pemasukan" value={formatFinancialAmount(todayIncomeTotal)} detail="Transaksi masuk hari ini" icon={<ArrowUpRight size={17} />} format="currency" />
                <StatCard label="Total pengeluaran" value={formatFinancialAmount(todayExpenseTotal)} detail="Transaksi keluar hari ini" icon={<ArrowDownRight size={17} />} format="currency" />
                <StatCard label="Saldo bersih" value={formatFinancialAmount(todayIncomeTotal - todayExpenseTotal)} detail="Pemasukan dikurangi pengeluaran hari ini" icon={<Wallet size={17} />} format="currency" important={todayIncomeTotal < todayExpenseTotal} />
              </div>
              <div className="finance-grid">
                <section className="admin-panel finance-entry-panel">
                  <div className="admin-panel-head"><div><h2>Catat transaksi</h2><p>Masukkan pemasukan atau pengeluaran baru.</p></div></div>
                  <form className="finance-form" onSubmit={submitFinanceTransaction}>
                    <div className="finance-field"><Label id="finance-type-label">Jenis transaksi</Label><Select name="type" defaultValue="income"><SelectTrigger aria-labelledby="finance-type-label"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="income">Pemasukan</SelectItem><SelectItem value="expense">Pengeluaran</SelectItem></SelectContent></Select></div>
                    <Label className="finance-field"><span>Nominal (Rp)</span><Input name="amount" type="number" min="1" step="1" max="9007199254740991" placeholder="Contoh: 150000" required /></Label>
                    <Label className="finance-field"><span>Keterangan</span><Textarea name="description" rows={3} maxLength={500} placeholder="Contoh: Pembelian kabel untuk workshop" required /></Label>
                    <Label className="finance-field"><span>Bukti lampiran <small>Opsional · JPG, PNG, WebP, PDF · maks. 5 MB</small></span><Input name="attachment" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" /></Label>
                    <Button className="button button-dark finance-submit" type="submit" disabled={financeSaving}><Plus size={15} />{financeSaving ? "Menyimpan..." : "Simpan transaksi"}</Button>
                  </form>
                </section>
                <section className="admin-panel full-panel finance-history-panel">
                  <div className="admin-panel-head"><div><h2>Transaksi hari ini</h2><p>{todayFinanceTransactions.length} transaksi tercatat hari ini.</p></div><Button className="admin-text-button" variant="ghost" type="button" onClick={() => void loadFinanceLedger()} disabled={financeLoading}>Muat ulang <Activity size={15} /></Button></div>
                  <DataTable className="admin-table finance-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Waktu</TableHead>
                        <TableHead>Jenis</TableHead>
                        <TableHead>Nominal</TableHead>
                        <TableHead>Keterangan</TableHead>
                        <TableHead>Bukti</TableHead>
                        <TableHead className="text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    {financeLoading ? <TableSkeletonRows columns={6} /> : (
                      <TableBody>
                        {todayFinanceTransactions.map((transaction) => (
                          <TableRow key={transaction.id}>
                            <TableCell className="date-cell">{new Date(transaction.createdAt).toLocaleString("id-ID")}</TableCell>
                            <TableCell><StatusBadge status={transaction.type === "income" ? "Pemasukan" : "Pengeluaran"} /></TableCell>
                            <TableCell className={`finance-amount ${transaction.type}`}>{transaction.type === "income" ? "+" : "−"}{formatFinancialAmount(transaction.amount)}</TableCell>
                            <TableCell className="finance-description">{transaction.description}</TableCell>
                            <TableCell>{transaction.attachment ? <a className="finance-attachment" href={`/api/v1/finance/attachments/${encodeURIComponent(transaction.attachment)}`} download><Paperclip size={13} /> Unduh</a> : <span className="finance-no-attachment">—</span>}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setEditingTransaction(transaction)}
                                aria-label={`Edit transaksi ID-${transaction.id}`}
                              >
                                <Pencil size={13} /> Edit
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                        {!todayFinanceTransactions.length && <TableRow><TableCell colSpan={6}><EmptyState icon={<Wallet size={20} />} title="Belum ada transaksi hari ini" description="Transaksi yang dicatat hari ini akan tampil di sini." /></TableCell></TableRow>}
                      </TableBody>
                    )}
                  </DataTable>
                </section>
              </div>

              <EditFinanceDialog
                transaction={editingTransaction}
                open={editingTransaction !== null}
                onOpenChange={(open) => {
                  if (!open) setEditingTransaction(null);
                }}
                onSuccess={() => {
                  setNotice("Transaksi keuangan berhasil diperbarui.");
                  void loadFinanceLedger();
                  setEditingTransaction(null);
                }}
              />
            </>
          )}

          {view === "reports" && <AdminReports />}
          {view === "booking-reports" && <AdminServiceReports kind="booking" />}
          {view === "order-reports" && <AdminServiceReports kind="order" />}
          {view === "works" && <AdminKaryaManager />}

          {view === "bookings" && (
            <>
              <PageHeader breadcrumb="Booking" title="Booking service" description="Tinjau permintaan pelanggan dan perbarui status penanganan." actions={<ButtonLink href="/booking" className="button button-dark" variant="default"><Plus size={16} />Buat booking</ButtonLink>} />
              <section className="admin-panel full-panel booking-list-panel">
                <div className="booking-toolbar">
                  <label className="admin-search"><Search size={17} aria-hidden="true" /><Input aria-label="Cari booking" placeholder="Cari nama, telepon, atau kode..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
                  <label className="admin-date-filter"><span>Dari</span><Input type="date" aria-label="Tanggal mulai booking" value={bookingStartDate} onChange={(event) => setBookingStartDate(event.target.value)} /></label>
                  <label className="admin-date-filter"><span>Sampai</span><Input type="date" aria-label="Tanggal akhir booking" value={bookingEndDate} onChange={(event) => setBookingEndDate(event.target.value)} /></label>
                  {(search || bookingStartDate || bookingEndDate) && <Button type="button" variant="ghost" size="sm" onClick={() => { setSearch(""); setBookingStartDate(""); setBookingEndDate(""); }}>Hapus filter</Button>}
                </div>
                <Tabs value={bookingStatusFilter} onValueChange={(value) => {
                  if (value === "Semua" || value === "Menunggu" || value === "Dikonfirmasi" || value === "Selesai" || value === "Dibatalkan") setBookingStatusFilter(value);
                }}>
                  <TabsList className="booking-status-tabs" aria-label="Filter status booking">
                    {(["Menunggu", "Dikonfirmasi", "Selesai", "Dibatalkan", "Semua"] as const).map((status) => {
                      const count = status === "Semua" ? generalBookings.length : generalBookings.filter((booking) => booking.status === status).length;
                      return (
                        <TabsTrigger key={status} value={status}>
                          {status === "Menunggu" && count > 0 && <span className="booking-tab-dot" aria-hidden="true" />}
                          <span className="booking-tab-label">{status}</span>
                          <span className="booking-tab-count">{count}</span>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </Tabs>
                <div className="booking-results-heading"><strong>{visibleBookings.length} booking</strong><span>Perbarui status dari tabel atau buka detail di panel samping.</span></div>
                <BookingTable
                  bookings={visibleBookings}
                  onStatusChange={updateStatus}
                  onBookingChange={updateBookingCustomerInList}
                  isLoading={dashboardLoading}
                  emptyTitle="Tidak ada booking di filter ini"
                  emptyDescription="Coba ubah kata pencarian, status, atau rentang tanggal."
                />
              </section>
            </>
          )}

          {view === "printing" && (
            <>
              <PageHeader
                breadcrumb="Printing"
                title="Antrean printing"
                description="Kelola pesanan pencetakan dokumen siswa dan kirim langsung ke printer device."
                actions={
                  <ButtonLink href="/print/detail/booking" className="button button-dark" variant="default">
                    <Plus size={16} />Buat printing
                  </ButtonLink>
                }
              />
              <section className="admin-panel full-panel booking-list-panel">
                <div className="booking-toolbar">
                  <label className="admin-search">
                    <Search size={17} aria-hidden="true" />
                    <Input aria-label="Cari antrean printing" placeholder="Cari nama, WhatsApp, kelas, jurusan, atau kode..." value={printingSearch} onChange={(event) => setPrintingSearch(event.target.value)} />
                  </label>
                  <label className="admin-date-filter">
                    <span>Dari</span>
                    <Input type="date" aria-label="Tanggal mulai printing" value={printingStartDate} onChange={(event) => setPrintingStartDate(event.target.value)} />
                  </label>
                  <label className="admin-date-filter">
                    <span>Sampai</span>
                    <Input type="date" aria-label="Tanggal akhir printing" value={printingEndDate} onChange={(event) => setPrintingEndDate(event.target.value)} />
                  </label>
                  {(printingSearch || printingStartDate || printingEndDate || printingStatusFilter !== "Semua") && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => { setPrintingSearch(""); setPrintingStartDate(""); setPrintingEndDate(""); setPrintingStatusFilter("Semua"); }}>
                      Hapus filter
                    </Button>
                  )}
                </div>
                <Tabs value={printingStatusFilter} onValueChange={(value) => {
                  if (value === "Semua" || value === "Menunggu" || value === "Dikonfirmasi" || value === "Siap diambil" || value === "Selesai" || value === "Dibatalkan") setPrintingStatusFilter(value);
                }}>
                  <TabsList className="booking-status-tabs" aria-label="Filter status printing">
                    {(["Menunggu", "Dikonfirmasi", "Siap diambil", "Selesai", "Dibatalkan", "Semua"] as const).map((status) => {
                      const count = status === "Semua" ? printingBookings.length : printingBookings.filter((booking) => booking.status === status).length;
                      return (
                        <TabsTrigger key={status} value={status}>
                          {status === "Menunggu" && count > 0 && <span className="booking-tab-dot" aria-hidden="true" />}
                          <span className="booking-tab-label">{status}</span>
                          <span className="booking-tab-count">{count}</span>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </Tabs>
                <div className="booking-results-heading">
                  <strong>{visiblePrintings.length} antrean printing</strong>
                  <span>Perbarui status proses dan cetak berkas langsung ke device.</span>
                </div>
                <PrintingTable
                  bookings={visiblePrintings}
                  onStatusChange={updateStatus}
                  onBookingChange={updateBookingCustomerInList}
                  isLoading={dashboardLoading}
                  emptyTitle="Tidak ada antrean printing di filter ini"
                  emptyDescription="Coba ubah kata pencarian, status, atau rentang tanggal."
                />
              </section>
            </>
          )}

          {view === "orders" && (
            <>
              <PageHeader
                breadcrumb="Pesanan"
                title="Pesanan katalog"
                description="Kelola pesanan produk dengan pembayaran dan pengambilan di workshop."
              />
              <section className="admin-panel full-panel booking-list-panel">
                <div className="booking-toolbar">
                  <label className="admin-search"><Search size={17} aria-hidden="true" /><Input aria-label="Cari pesanan" placeholder="Cari nama, telepon, produk, atau kode..." value={orderSearch} onChange={(event) => setOrderSearch(event.target.value)} /></label>
                  <label className="admin-date-filter"><span>Dari</span><Input type="date" aria-label="Tanggal mulai pesanan" value={orderStartDate} onChange={(event) => setOrderStartDate(event.target.value)} /></label>
                  <label className="admin-date-filter"><span>Sampai</span><Input type="date" aria-label="Tanggal akhir pesanan" value={orderEndDate} onChange={(event) => setOrderEndDate(event.target.value)} /></label>
                  {(orderSearch || orderStartDate || orderEndDate || orderStatusFilter !== "Semua") && <Button type="button" variant="ghost" size="sm" onClick={() => { setOrderSearch(""); setOrderStartDate(""); setOrderEndDate(""); setOrderStatusFilter("Semua"); }}>Hapus filter</Button>}
                </div>
                <Tabs value={orderStatusFilter} onValueChange={(value) => {
                  if (value === "Semua" || value === "Menunggu" || value === "Diproses" || value === "Selesai" || value === "Dibatalkan") setOrderStatusFilter(value);
                }}>
                  <TabsList className="booking-status-tabs" aria-label="Filter status pesanan">
                    {(["Menunggu", "Diproses", "Selesai", "Dibatalkan", "Semua"] as const).map((status) => {
                      const count = status === "Semua" ? catalogOrders.length : catalogOrders.filter((order) => order.status === status).length;
                      return (
                        <TabsTrigger key={status} value={status}>
                          {status === "Menunggu" && count > 0 && <span className="booking-tab-dot" aria-hidden="true" />}
                          <span className="booking-tab-label">{status}</span><span className="booking-tab-count">{count}</span>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </Tabs>
                <div className="booking-results-heading"><strong>{visibleOrders.length} pesanan</strong><span>Edit data pelanggan atau buka detail lengkap pesanan.</span></div>
                <OrderTable
                  orders={visibleOrders}
                  onStatusChange={updateCatalogOrderStatus}
                  onOrderChange={(updatedOrder) => setCatalogOrders((current) => current.map((order) => order.code === updatedOrder.code ? updatedOrder : order))}
                  isLoading={dashboardLoading}
                />
              </section>
            </>
          )}

          {view === "catalog" && (
            <>
              <PageHeader breadcrumb="Katalog" title="Katalog" description="Kelola produk dan layanan yang ditampilkan di website." actions={<Button className="button button-dark" onClick={() => openEditor()}><Plus size={16} />Tambah item</Button>} />
              {formOpen && <CatalogEditor key={editing?.id ?? "new-item"} item={editing} onSave={submitCatalogItem} onCancel={() => { setFormOpen(false); setEditing(null); }} />}
              <section className="admin-panel full-panel">
                <div className="admin-panel-head"><div><h2>Produk dan layanan</h2><p>Semua item yang saat ini tampil di website.</p></div></div>
                <CatalogTable catalog={catalog} onEdit={openEditor} onDelete={handleDeleteCatalogItem} isLoading={dashboardLoading} />
              </section>
            </>
          )}
          {view === "contacts" && (
            <>
              <PageHeader breadcrumb="Pesan kontak" title="Pesan kontak" description="Baca pesan yang dikirim pelanggan melalui website." actions={<Button variant="outline" onClick={() => void loadContactMessages()} disabled={contactsLoading}><Activity size={16} />Muat ulang</Button>} />
              {contactError && <Alert variant="destructive" className="admin-notice error-notice"><AlertDescription>{contactError}</AlertDescription></Alert>}
              <section className="admin-panel admin-inbox">
                <div className="admin-inbox-list">
                  <div className="admin-inbox-list-head"><h2>Pesan terbaru</h2><span>{contactMessages.length}</span></div>
                  {contactsLoading ? (
                    <div className="admin-inbox-skeleton">{Array.from({ length: 5 }, (_, index) => <Skeleton className="admin-inbox-skeleton-row" key={index} />)}</div>
                  ) : contactMessages.length ? (
                    <div className="admin-inbox-items">
                      {contactMessages.map((contact, index) => (
                        <Button key={contact.id} type="button" variant="ghost" className={`admin-inbox-item${selectedContactId === contact.id ? " selected" : ""}`} aria-pressed={selectedContactId === contact.id} onClick={() => setSelectedContactId(contact.id)}>
                          <span className="admin-inbox-item-top"><strong>{contact.name}</strong><time dateTime={contact.createdAt} title={new Date(contact.createdAt).toLocaleString("id-ID")}>{formatRelativeTime(contact.createdAt)}</time></span>
                          <span className="admin-inbox-item-meta">{contact.contactMethod === "email" ? "Email" : "WhatsApp"} · {contact.contactValue}</span>
                          <span className="admin-inbox-item-message">{contact.message}</span>
                          {index === 0 && <span className="admin-inbox-new" title="Pesan paling baru">Terbaru</span>}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <EmptyState icon={<Mail size={20} />} title="Inbox kosong" description="Pesan dari pelanggan akan muncul di sini." />
                  )}
                </div>
                <div className="admin-inbox-detail">
                  {selectedContact ? (
                    <>
                      <div className="admin-inbox-detail-head">
                        <span className="contact-method-pill">{selectedContact.contactMethod === "email" ? "Email" : "WhatsApp"}</span>
                        <time dateTime={selectedContact.createdAt} title={new Date(selectedContact.createdAt).toLocaleString("id-ID")}>{formatRelativeTime(selectedContact.createdAt)}</time>
                      </div>
                      <h2>{selectedContact.name}</h2>
                      <a className="admin-inbox-contact-value" href={getContactReplyHref(selectedContact)} target={selectedContact.contactMethod === "whatsapp" ? "_blank" : undefined} rel={selectedContact.contactMethod === "whatsapp" ? "noreferrer" : undefined}>{selectedContact.contactValue}<ExternalLink size={14} /></a>
                      <div className="admin-inbox-message">{selectedContact.message}</div>
                      <ButtonLink className="button button-blue" href={getContactReplyHref(selectedContact)} target={selectedContact.contactMethod === "whatsapp" ? "_blank" : undefined} rel={selectedContact.contactMethod === "whatsapp" ? "noreferrer" : undefined}>
                        <Mail size={16} />Balas pesan
                      </ButtonLink>
                    </>
                  ) : (
                    <EmptyState icon={<Mail size={20} />} title="Pilih pesan" description="Pilih pesan di daftar untuk membaca isi lengkapnya." />
                  )}
                </div>
              </section>
            </>
          )}
          {view === "scanner" && (
            <>
              <PageHeader breadcrumb="Scan QR" title="Verifikasi booking" description="Pindai kode pelanggan untuk membuka detail permintaan." />
              <AdminScanner />
            </>
          )}
          {view === "tools-generator" && (
            <>
              <PageHeader
                breadcrumb="Alat"
                title="Generator QR & PDF"
                description="Buat QR Code kustom dan cetak/unduh dokumen PDF secara langsung dari peramban tanpa disimpan ke basis data."
              />
              <AdminToolsGenerator />
            </>
          )}
          {view === "history" && (
            <>
              <PageHeader breadcrumb="Riwayat login" title="Riwayat login" description="Periksa aktivitas akses ke dashboard admin." actions={<Button variant="outline" onClick={() => void loadLoginHistory()} disabled={historyLoading}><Activity size={16} />Muat ulang</Button>} />
              {historyError && <Alert variant="destructive" className="admin-notice error-notice"><AlertDescription>{historyError}</AlertDescription></Alert>}
              <section className="admin-panel full-panel">
                <div className="admin-panel-head"><div><h2>Aktivitas akses</h2><p>{loginHistory.length} percobaan tercatat.</p></div></div>
                <DataTable className="admin-table login-history-table">
                  <TableHeader><TableRow><TableHead>Waktu</TableHead><TableHead>Akun</TableHead><TableHead>Alamat IP</TableHead><TableHead>Status</TableHead><TableHead>Perangkat</TableHead></TableRow></TableHeader>
                  {historyLoading ? <TableSkeletonRows columns={5} /> : (
                    <TableBody>
                      {loginHistory.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell><time dateTime={entry.createdAt} title={new Date(entry.createdAt).toLocaleString("id-ID")}>{formatRelativeTime(entry.createdAt)}</time></TableCell>
                          <TableCell>{entry.username || "—"}</TableCell>
                          <TableCell><code className="admin-mono-value">{entry.ipAddress}</code></TableCell>
                          <TableCell><StatusBadge status={entry.success ? "Berhasil" : "Gagal"} /></TableCell>
                          <TableCell><span className="login-device">{getDeviceLabel(entry.userAgent)}<small>{entry.userAgent || "Informasi peramban tidak tersedia"}</small></span></TableCell>
                        </TableRow>
                      ))}
                      {!loginHistory.length && <TableRow><TableCell colSpan={5}><EmptyState icon={<ShieldCheck size={20} />} title="Belum ada aktivitas login" description="Percobaan login admin akan tercatat di halaman ini." /></TableCell></TableRow>}
                    </TableBody>
                  )}
                </DataTable>
              </section>
            </>
          )}
          {(!currentUser ||
            currentUser.role === "superadmin" ||
            currentUser.permissions.includes("petugas") ||
            currentUser.permissions.includes(view)) &&
            (view === "petugas" || view === "petugas-rekap" || view === "petugas-income" || view === "petugas-reports") && (
            <>
              <PageHeader
                breadcrumb="Petugas"
                title={
                  view === "petugas"
                    ? "Absensi Petugas TEFA"
                    : view === "petugas-rekap"
                      ? "Rekap & Laporan Absensi"
                      : view === "petugas-reports"
                        ? "Laporan Absensi Petugas"
                        : "Income Petugas TEFA"
                }
                description={
                  view === "petugas"
                    ? "Absensi harian (terkunci untuk hari ini), daftar petugas aktif, dan reset daftar petugas otomatis setiap 3 hari pukul 14:00 WIB."
                    : view === "petugas-rekap" || view === "petugas-reports"
                      ? "Rekapitulasi absensi per siklus 3 hari, harian, bulanan, dan ekspor Excel berwarna."
                      : "Kalkulator pembagian income per kinerja dan kehadiran serta riwayat pembagian per siklus."
                }
              />
              <AdminPetugasView
                currentUser={currentUser}
                mode={
                  view === "petugas-rekap" || view === "petugas-reports"
                    ? "laporan"
                    : view === "petugas-income"
                      ? "income"
                      : "absensi"
                }
                initialIncomePeriod={incomePeriodTarget}
                onOpenIncomePage={(start, end) => {
                  setIncomePeriodTarget({ start, end });
                  navigateToView("petugas-income");
                }}
              />
            </>
          )}
          {view === "ratings" && (
            <>
              <PageHeader
                breadcrumb="Komunikasi"
                title="Kelola Rating & Ulasan Pelanggan"
                description="Moderasi ulasan kepuasan pelanggan, kelola reputasi TEFA, serta sembunyikan atau edit kata-kata tidak pantas."
              />
              <AdminRatingsView />
            </>
          )}
          {view === "settings-account" && (
            <>
              <PageHeader
                breadcrumb="Pengaturan"
                title="Pengaturan Akun"
                description="Informasi profil akun, status hak akses, dan pengaturan nomor WhatsApp CS petugas shift aktif."
              />
              <AdminSettingsAccountView currentUser={currentUser} />
            </>
          )}
          {view === "accounts" && (
            currentUser?.role === "superadmin" ? (
              <>
                <PageHeader
                  breadcrumb="Keamanan"
                  title="Konfigurasi Admin"
                  description="Kelola akun admin TEFA per kelas/jurusan, atur hak akses fitur modul, dan perbarui password Superadmin."
                />
                <AdminAccountsView currentUser={currentUser} />
              </>
            ) : (
              <div style={{ padding: "3rem 1.5rem", textAlign: "center", background: "var(--card-bg)", borderRadius: "0.5rem", border: "1px solid var(--border-color)", margin: "1.5rem 0" }}>
                <div style={{ display: "inline-flex", padding: "1rem", borderRadius: "50%", background: "rgba(239, 68, 68, 0.1)", color: "#ef4444", marginBottom: "1rem" }}>
                  <Lock size={32} />
                </div>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: "0 0 0.5rem" }}>Khusus Superadmin</h2>
                <p style={{ color: "var(--muted-foreground)", maxWidth: "480px", margin: "0 auto" }}>
                  Halaman konfigurasi akun admin hanya dapat diakses oleh akun Superadmin untuk menjaga keamanan hak akses siswa.
                </p>
              </div>
            )
          )}
          {view === "database" && (
            currentUser?.role === "superadmin" ? (
              <>
                <PageHeader
                  breadcrumb="Keamanan"
                  title="Database & SQL Studio"
                  description="Monitoring penyimpanan real-time, eksekusi kueri SQL interaktif langsung, dan pemeliharaan data operasional."
                />
                <AdminDatabaseView currentUser={currentUser} />
              </>
            ) : (
              <div style={{ padding: "3rem 1.5rem", textAlign: "center", background: "var(--card-bg)", borderRadius: "0.5rem", border: "1px solid var(--border-color)", margin: "1.5rem 0" }}>
                <div style={{ display: "inline-flex", padding: "1rem", borderRadius: "50%", background: "rgba(239, 68, 68, 0.1)", color: "#ef4444", marginBottom: "1rem" }}>
                  <Lock size={32} />
                </div>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: "0 0 0.5rem" }}>Khusus Superadmin</h2>
                <p style={{ color: "var(--muted-foreground)", maxWidth: "480px", margin: "0 auto 1.5rem" }}>
                  Halaman inspeksi database dan SQL editor hanya dapat diakses oleh Superadmin.
                </p>
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}
