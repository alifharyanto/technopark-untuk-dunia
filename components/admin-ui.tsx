"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import {
  Activity,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Coins,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Printer,
  QrCode,
  ShoppingBag,
  ScanQrCode,
  ShieldCheck,
  Star,
  UserCog,
  UsersRound,
  Wallet,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Badge } from "@/components/ui/badge";
import { Table } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export type AdminView =
  | "dashboard"
  | "finance"
  | "reports"
  | "bookings"
  | "printing"
  | "orders"
  | "booking-reports"
  | "order-reports"
  | "catalog"
  | "works"
  | "petugas"
  | "petugas-rekap"
  | "petugas-income"
  | "petugas-reports"
  | "contacts"
  | "ratings"
  | "scanner"
  | "tools-generator"
  | "history"
  | "settings-account"
  | "accounts"
  | "database";

export type ChartPoint = {
  label: string;
  bookings?: number;
  highlight?: boolean;
};

export type AdminUserData = {
  id?: number;
  username: string;
  role: "superadmin" | "admin_tefa";
  className?: string;
  status?: "active" | "blocked";
  permissions: string[];
};

const navigationGroups: {
  label: string;
  items: {
    view: AdminView;
    label: string;
    icon: typeof LayoutDashboard;
    isSub?: boolean;
    superadminOnly?: boolean;
  }[];
}[] = [
  {
    label: "Utama",
    items: [
      { view: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { view: "catalog", label: "Katalog", icon: Package },
      { view: "works", label: "Karya", icon: BriefcaseBusiness },
    ],
  },
  {
    label: "Service",
    items: [
      { view: "bookings", label: "Booking", icon: ClipboardList },
      { view: "printing", label: "Printing", icon: Printer },
      { view: "orders", label: "Pesanan", icon: ShoppingBag },
      { view: "booking-reports", label: "Laporan booking", icon: FileSpreadsheet, isSub: true },
      { view: "order-reports", label: "Laporan pesanan", icon: FileSpreadsheet, isSub: true },
    ],
  },
  {
    label: "Keuangan",
    items: [
      { view: "finance", label: "Keuangan", icon: Wallet },
      { view: "reports", label: "Laporan", icon: FileSpreadsheet, isSub: true },
    ],
  },
  {
    label: "Petugas",
    items: [
      { view: "petugas", label: "Absensi Petugas", icon: UsersRound },
      { view: "petugas-rekap", label: "Rekap & Laporan", icon: CalendarDays, isSub: true },
      { view: "petugas-income", label: "Income Petugas", icon: Coins, isSub: true },
      { view: "petugas-reports", label: "Laporan Absensi", icon: FileSpreadsheet, isSub: true },
    ],
  },
  {
    label: "Komunikasi",
    items: [
      { view: "contacts", label: "Pesan kontak", icon: Mail },
      { view: "ratings", label: "Kelola Rating", icon: Star },
    ],
  },
  {
    label: "Alat",
    items: [
      { view: "scanner", label: "Scan QR", icon: ScanQrCode },
      { view: "tools-generator", label: "Generator QR & PDF", icon: QrCode },
    ],
  },
  {
    label: "Pengaturan",
    items: [
      { view: "settings-account", label: "Pengaturan Akun", icon: UserCog },
    ],
  },
  {
    label: "Keamanan",
    items: [
      { view: "accounts", label: "Konfigurasi Admin", icon: ShieldCheck, superadminOnly: true },
      { view: "history", label: "Riwayat login", icon: Activity },
      { view: "database", label: "Database & SQL", icon: Database, superadminOnly: true },
    ],
  },
];

type AppSidebarProps = {
  view: AdminView;
  pendingBookings: number;
  pendingPrintings?: number;
  pendingOrders: number;
  contactCount: number;
  currentUser?: AdminUserData | null;
  onNavigate: (view: AdminView) => void;
  onLogout: () => void;
};

function SidebarNavigation({
  view,
  pendingBookings,
  pendingPrintings,
  pendingOrders,
  contactCount,
  currentUser,
  onNavigate,
  onSelect,
}: AppSidebarProps & { onSelect?: () => void }) {
  const isSuperAdmin = !currentUser || currentUser.role === "superadmin";

  const visibleGroups = navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (item.superadminOnly) {
          return isSuperAdmin;
        }
        if (isSuperAdmin) return true;
        if (item.view === "accounts") return true;
        if (item.view === "petugas" || item.view === "petugas-rekap" || item.view === "petugas-income" || item.view === "petugas-reports") {
          return currentUser.permissions.includes("petugas");
        }
        return currentUser.permissions.includes(item.view);
      }),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      <Link className="brand admin-brand" href="/" aria-label="Untuk Dunia">
        <Image src="/assets/logo/untuk-dunia.png" alt="Untuk Dunia" width={120} height={48} className="admin-brand-logo" priority />
      </Link>
      <div className="workspace-label">WORKSPACE<span>ADMINISTRATOR</span></div>
      <nav className="admin-nav" aria-label="Navigasi dashboard">
        {visibleGroups.map((group) => (
          <div className="admin-nav-group" key={group.label}>
            <h2>{group.label}</h2>
            {group.items.map(({ view: itemView, label, icon: Icon, isSub }) => {
              const count = itemView === "bookings"
                ? pendingBookings
                : itemView === "printing"
                  ? pendingPrintings
                  : itemView === "orders"
                    ? pendingOrders
                    : itemView === "contacts"
                      ? contactCount
                      : undefined;
              return (
                <Button
                  type="button"
                  variant="ghost"
                  key={itemView}
                  className={`admin-nav-item${isSub ? " subitem" : ""}${view === itemView ? " selected" : ""}`}
                  aria-current={view === itemView ? "page" : undefined}
                  onClick={() => {
                    onNavigate(itemView);
                    onSelect?.();
                  }}
                >
                  <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
                  <span>{label}</span>
                  {count !== undefined && count > 0 && <span className="nav-count">{count}</span>}
                </Button>
              );
            })}
          </div>
        ))}
      </nav>
    </>
  );
}

function SidebarFooter({ onLogout, currentUser }: Pick<AppSidebarProps, "onLogout" | "currentUser">) {
  const isSuper = !currentUser || currentUser.role === "superadmin";
  const displayName = isSuper
    ? "Superadmin"
    : (currentUser?.className ? `Admin ${currentUser.className}` : currentUser?.username || "Admin Tefa");
  const subtitle = isSuper
    ? "Root / Superadministrator"
    : `Admin Tefa • ${currentUser?.className || "Siswa"}`;
  const avatarInitials = isSuper
    ? "SA"
    : (currentUser?.className ? currentUser.className.slice(0, 2).toUpperCase() : "AT");

  return (
    <div className="sidebar-bottom">
      <ButtonLink className="admin-create-booking" href="/booking" variant="default">
        <Wrench size={17} strokeWidth={1.75} />
        Buat booking
      </ButtonLink>
      <div className="admin-user">
        <span className="user-avatar">{avatarInitials}</span>
        <span className="admin-user-copy">
          <strong>{displayName}</strong>
          <small>{subtitle}</small>
        </span>
        <Button type="button" variant="ghost" size="icon-sm" className="admin-user-logout" onClick={onLogout} aria-label="Keluar dari dashboard">
          <LogOut size={16} strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
}

export function AppSidebar(props: AppSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <aside className="admin-sidebar">
        <SidebarNavigation {...props} />
        <SidebarFooter onLogout={props.onLogout} currentUser={props.currentUser} />
      </aside>
      <div className="admin-mobile-sidebar">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger render={<Button type="button" variant="outline" size="icon" className="admin-mobile-trigger" aria-label="Buka navigasi admin" />}>
            <Menu size={19} strokeWidth={1.75} />
          </SheetTrigger>
          <SheetContent className="admin-mobile-sheet" side="left" showCloseButton>
            <SheetHeader className="admin-mobile-sheet-header">
              <SheetTitle>Navigasi admin</SheetTitle>
            </SheetHeader>
            <SidebarNavigation {...props} onSelect={() => setMobileOpen(false)} />
            <SidebarFooter onLogout={props.onLogout} currentUser={props.currentUser} />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}

export function PageHeader({
  breadcrumb,
  title,
  description,
  actions,
}: {
  breadcrumb: string;
  title: string;
  description: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="admin-page-heading">
      <div>
        <div className="admin-page-breadcrumb"><span>Workspace</span><ChevronRight size={14} aria-hidden="true" /><span>{breadcrumb}</span></div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="admin-page-actions">{actions}</div>}
    </header>
  );
}

export function StatCard({
  label,
  value,
  detail,
  icon,
  important = false,
  sparkline,
  format = "number",
}: {
  label: string;
  value: number | string;
  detail: string;
  icon: React.ReactNode;
  important?: boolean;
  sparkline?: number[];
  format?: "number" | "currency";
}) {
  const chartPoints = sparkline?.length
    ? sparkline.map((point, index) => {
      const max = Math.max(...sparkline, 1);
      const min = Math.min(...sparkline, 0);
      const range = Math.max(max - min, 1);
      const x = sparkline.length === 1 ? 50 : (index / (sparkline.length - 1)) * 100;
      const y = 24 - ((point - min) / range) * 20;
      return `${x},${y}`;
    }).join(" ")
    : undefined;

  return (
    <article className={`admin-stat-card${important ? " is-important" : ""}`}>
      <div className="admin-stat-heading">
        <span>{label}</span>
        <span className="admin-stat-icon">{icon}</span>
      </div>
      <strong className={`admin-stat-value${format === "currency" ? " is-currency" : ""}`}>{value}</strong>
      <div className="admin-stat-footer">
        <span className={important ? "admin-stat-note is-warning" : "admin-stat-note"}>{important && <i aria-hidden="true" />}{detail}</span>
        {chartPoints && <svg className="admin-sparkline" viewBox="0 0 100 28" aria-hidden="true"><polyline points={chartPoints} /></svg>}
      </div>
    </article>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLocaleLowerCase("id-ID");
  const tone = normalized.includes("selesai") || normalized.includes("berhasil") || normalized.includes("tampil") || normalized.includes("pemasukan")
    ? "success"
    : normalized.includes("gagal") || normalized.includes("batal") || normalized.includes("pengeluaran")
      ? "danger"
      : normalized.includes("siap")
        ? "accent"
        : normalized.includes("konfirmasi")
          ? "info"
          : "warning";
  return (
    <Badge variant="outline" className={`admin-status-badge ${tone}`}>
      <span className="admin-status-dot" aria-hidden="true" />
      {status}
    </Badge>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="admin-empty-state">
      <span className="admin-empty-icon">{icon}</span>
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function DataTable({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className="admin-data-table-scroll"><Table className={className}>{children}</Table></div>;
}

export function ChartCard({
  title,
  total,
  data,
  range,
  onRangeChange,
}: {
  title: string;
  total: string;
  data: ChartPoint[];
  range?: "Harian" | "Mingguan";
  onRangeChange?: (range: "Harian" | "Mingguan") => void;
}) {
  return (
    <section className="admin-panel chart-panel">
      <div className="admin-panel-head chart-panel-head">
        <div>
          <h2>{title}</h2>
          <span className="chart-total">{total}</span>
        </div>
        {range && onRangeChange && (
          <div className="chart-range-control" role="group" aria-label="Rentang grafik">
            {(["Harian", "Mingguan"] as const).map((option) => (
              <Button key={option} type="button" size="sm" variant={range === option ? "secondary" : "ghost"} aria-pressed={range === option} onClick={() => onRangeChange(option)}>
                {option}
              </Button>
            ))}
          </div>
        )}
      </div>
      {data.length ? (
        <div className="chart-area" role="img" aria-label={title}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke="var(--admin-border)" strokeDasharray="3 4" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "var(--admin-muted)", fontSize: 12.5 }} tickMargin={10} />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={32}
                allowDecimals={false}
                tick={{ fill: "var(--admin-muted)", fontSize: 12.5 }}
              />
              <Tooltip
                cursor={{ fill: "var(--admin-hover)" }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="admin-chart-tooltip">
                      <strong>{label}</strong>
                      {payload.map((item) => (
                        <div key={String(item.dataKey)}>
                          <span><i style={{ backgroundColor: item.color }} />{item.name}</span>
                          <b>{item.value} booking</b>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              <Bar dataKey="bookings" name="Booking" fill="var(--admin-chart-muted)" radius={[4, 4, 0, 0]} maxBarSize={56}>
                {data.map((point) => <Cell key={point.label} fill={point.highlight ? "var(--admin-accent)" : "var(--admin-chart-muted)"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState icon={<CalendarDays size={20} />} title="Belum ada data grafik" description="Aktivitas akan muncul setelah ada catatan pada rentang ini." />
      )}
      <div className="chart-footnote"><span><i aria-hidden="true" />Permintaan booking</span><span>{data.length ? `${data.length} titik data` : "Menunggu data"}</span></div>
    </section>
  );
}
