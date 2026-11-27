"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  Pencil,
  RotateCcw,
  Wallet,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin-ui";
import { EditFinanceDialog } from "@/components/edit-finance-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  addCalendarDays,
  getCalendarDayCount,
  parseCalendarDate,
  type ReportGranularity,
} from "@/lib/reports/periods";

const GRANULARITIES: { value: ReportGranularity; label: string }[] = [
  { value: "day", label: "Harian" },
  { value: "week", label: "Mingguan" },
  { value: "month", label: "Bulanan" },
  { value: "year", label: "Tahunan" },
];

const PRESETS = [
  { value: "today", label: "Hari ini" },
  { value: "last7", label: "7 hari terakhir" },
  { value: "last30", label: "30 hari terakhir" },
  { value: "thisMonth", label: "Bulan ini" },
  { value: "lastMonth", label: "Bulan lalu" },
  { value: "thisQuarter", label: "Kuartal ini" },
  { value: "thisYear", label: "Tahun ini" },
  { value: "lastYear", label: "Tahun lalu" },
  { value: "custom", label: "Kustom" },
] as const;

type Preset = typeof PRESETS[number]["value"];
type ReportType = "all" | "income" | "expense";
type ReportFilters = {
  granularity: ReportGranularity;
  from: string;
  to: string;
  type: ReportType;
  categoryIds: string[];
  preset: Preset;
};

type Comparison = {
  amount: string;
  percentBasisPoints: string | null;
};

type ReportSummary = {
  totalIncome: string;
  totalExpense: string;
  net: string;
  transactionCount: number;
  periodCount: number;
  averageNetPerPeriod: string;
  comparison: { income: Comparison; expense: Comparison; net: Comparison };
  previous: { totalIncome: string; totalExpense: string; net: string; transactionCount: number };
};

type ReportPeriod = {
  periodStart: string;
  periodEnd: string;
  label: string;
  income: string;
  expense: string;
  net: string;
  transactionCount: number;
  averagePerTransaction: string;
};

type ReportCategory = {
  categoryId: string;
  name: string;
  transactionCount: number;
  total: string;
  percentBasisPoints: string;
};

type ReportPayload = {
  summary: ReportSummary;
  series: ReportPeriod[];
  categories: { income: ReportCategory[]; expense: ReportCategory[] };
};

type ReportTransaction = {
  id: string;
  type: "income" | "expense";
  amount: string;
  description: string;
  attachment: string | null;
  createdAt: string;
};

type TransactionPayload = {
  transactions: ReportTransaction[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
};

type SortKey = "periodStart" | "income" | "expense" | "net" | "transactionCount";
type SortState = { key: SortKey; direction: "asc" | "desc" };
type ChartPoint = ReportPeriod & { incomePlot: number; expensePlot: number; netPlot: number };

function jakartaToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) throw new Error("Tanggal Asia/Jakarta tidak dapat dibaca.");
  return `${year}-${month}-${day}`;
}

function monthStart(value: string) {
  return `${value.slice(0, 7)}-01`;
}

function monthEnd(value: string) {
  const date = parseCalendarDate(value);
  if (!date) throw new RangeError("Tanggal bulan tidak valid.");
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
}

function defaultFilters(granularity: ReportGranularity): ReportFilters {
  const today = jakartaToday();
  const year = today.slice(0, 4);
  if (granularity === "day") return { granularity, from: today, to: today, type: "all", categoryIds: [], preset: "today" };
  if (granularity === "week") return { granularity, from: addCalendarDays(today, -6), to: today, type: "all", categoryIds: [], preset: "last7" };
  if (granularity === "year") return { granularity, from: `${year}-01-01`, to: today, type: "all", categoryIds: [], preset: "thisYear" };
  return { granularity, from: `${year}-01-01`, to: today, type: "all", categoryIds: [], preset: "thisYear" };
}

function presetRange(preset: Preset, today: string) {
  const year = Number(today.slice(0, 4));
  if (preset === "today") return { from: today, to: today };
  if (preset === "last7") return { from: addCalendarDays(today, -6), to: today };
  if (preset === "last30") return { from: addCalendarDays(today, -29), to: today };
  if (preset === "thisMonth") return { from: monthStart(today), to: today };
  if (preset === "lastMonth") {
    const previousMonth = addCalendarDays(monthStart(today), -1);
    return { from: monthStart(previousMonth), to: monthEnd(previousMonth) };
  }
  if (preset === "thisQuarter") {
    const month = Number(today.slice(5, 7));
    const quarterStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
    return { from: `${year}-${String(quarterStartMonth).padStart(2, "0")}-01`, to: today };
  }
  if (preset === "lastYear") return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` };
  return { from: `${year}-01-01`, to: today };
}

function parseFiltersFromUrl() {
  const fallback = defaultFilters("month");
  if (typeof window === "undefined") return fallback;
  const query = new URLSearchParams(window.location.search);
  const granularityValue = query.get("granularity");
  const granularity = GRANULARITIES.some((item) => item.value === granularityValue)
    ? granularityValue as ReportGranularity
    : fallback.granularity;
  const from = query.get("from") ?? "";
  const to = query.get("to") ?? "";
  const typeValue = query.get("type");
  const type: ReportType = typeValue === "income" || typeValue === "expense" ? typeValue : "all";
  const categoryIds = query.get("categoryIds")?.split(",").filter((value) => value === "uncategorized") ?? [];
  const presetValue = query.get("preset");
  const preset = PRESETS.some((item) => item.value === presetValue)
    ? presetValue as Preset
    : query.has("from") || query.has("to")
      ? "custom"
      : defaultFilters(granularity).preset;
  if (!parseCalendarDate(from) || !parseCalendarDate(to) || from > to) {
    return { ...defaultFilters(granularity), type, categoryIds, preset: defaultFilters(granularity).preset };
  }
  return { granularity, from, to, type, categoryIds, preset };
}

function getApiSearch(filters: ReportFilters, page?: number, pageSize?: number) {
  const query = new URLSearchParams({
    granularity: filters.granularity,
    from: filters.from,
    to: filters.to,
  });
  if (filters.type !== "all") query.set("type", filters.type);
  if (filters.categoryIds.length) query.set("categoryIds", filters.categoryIds.join(","));
  if (page) query.set("page", String(page));
  if (pageSize) query.set("pageSize", String(pageSize));
  return query.toString();
}

function syncFiltersToUrl(filters: ReportFilters) {
  const query = new URLSearchParams(getApiSearch(filters));
  query.set("view", "reports");
  query.set("preset", filters.preset);
  const url = `${window.location.pathname}?${query.toString()}`;
  window.history.replaceState(window.history.state, "", url);
}

function formatCurrency(value: string | bigint) {
  const amount = typeof value === "bigint" ? value : BigInt(value);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatPercentBasisPoints(value: string | null) {
  if (value === null) return null;
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 })
    .format(Number(value) / 100);
}

function formatCompactCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function formatDate(value: string) {
  const date = parseCalendarDate(value);
  if (!date) return value;
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function formatDelta(comparison: Comparison) {
  const amount = BigInt(comparison.amount);
  const amountLabel = amount > BigInt(0) ? `+${formatCurrency(amount)}` : formatCurrency(amount);
  const percent = formatPercentBasisPoints(comparison.percentBasisPoints);
  if (percent === null) return `${amountLabel} vs periode lalu`;
  return `${amountLabel} · ${percent}% vs periode lalu`;
}

function deltaTone(comparison: Comparison, inverse = false) {
  const amount = BigInt(comparison.amount);
  if (amount === BigInt(0)) return "neutral";
  const positive = amount > BigInt(0);
  return (inverse ? !positive : positive) ? "positive" : "negative";
}

function isValidRange(filters: ReportFilters) {
  return Boolean(parseCalendarDate(filters.from) && parseCalendarDate(filters.to) && filters.from <= filters.to);
}

function isReportFiltersDefault(filters: ReportFilters) {
  const defaults = defaultFilters("month");
  return filters.granularity === defaults.granularity
    && filters.from === defaults.from
    && filters.to === defaults.to
    && filters.type === "all"
    && filters.categoryIds.length === 0;
}

async function getErrorMessage(response: Response, fallback: string) {
  const data = await response.json().catch(() => null) as { error?: string } | null;
  return data?.error ?? fallback;
}

function ReportKpi({
  label,
  value,
  comparison,
  important = false,
  inverseDelta = false,
  detail,
  negative = false,
}: {
  label: string;
  value: string;
  comparison?: Comparison;
  important?: boolean;
  inverseDelta?: boolean;
  detail?: string;
  negative?: boolean;
}) {
  const tone = comparison ? deltaTone(comparison, inverseDelta) : "neutral";
  return (
    <article className={`report-kpi${important ? " report-kpi-primary" : ""}${important && negative ? " negative" : important ? " positive" : ""}`}>
      <div className="report-kpi-heading">
        <span>{label}</span>
        {comparison && <span className={`report-delta ${tone}`}>{BigInt(comparison.amount) >= BigInt(0) ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{formatDelta(comparison)}</span>}
      </div>
      <strong className={`report-kpi-value${important ? " report-net-value" : ""}${negative ? " negative" : ""}`}>{value}</strong>
      {detail && <span className="report-kpi-detail">{detail}</span>}
    </article>
  );
}

function ReportChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
}) {
  if (!active || !payload?.length) return null;
  const point = payload.find((item) => isChartPoint(item.payload))?.payload;
  if (!isChartPoint(point)) return null;
  return (
    <div className="report-chart-tooltip">
      <strong>{point.label}</strong>
      <div><span>Pemasukan</span><b>{formatCurrency(point.income)}</b></div>
      <div><span>Pengeluaran</span><b>{formatCurrency(point.expense)}</b></div>
      <div><span>Selisih</span><b>{formatCurrency(point.net)}</b></div>
    </div>
  );
}

function isChartPoint(value: unknown): value is ChartPoint {
  return Boolean(value && typeof value === "object" && "periodStart" in value && "income" in value && "expense" in value && "net" in value);
}

function ReportTrendChart({ series, loading }: { series: ReportPeriod[]; loading: boolean }) {
  const [visible, setVisible] = useState({ income: true, expense: true, net: true });
  const chartData = useMemo<ChartPoint[]>(() => series.map((period) => ({
    ...period,
    incomePlot: Number(BigInt(period.income)),
    expensePlot: Number(BigInt(period.expense)),
    netPlot: Number(BigInt(period.net)),
  })), [series]);
  if (loading) return <Skeleton className="report-chart-skeleton" />;
  const hasTransactions = series.some((period) => period.transactionCount > 0);
  return (
    <section className="admin-panel report-chart-card">
      <header className="report-panel-heading">
        <div><h3>Tren transaksi</h3><p>Pemasukan, pengeluaran, dan selisih per periode.</p></div>
        <div className="report-chart-legend" aria-label="Seri grafik">
          <button type="button" aria-pressed={visible.income} onClick={() => setVisible((current) => ({ ...current, income: !current.income }))}><i className="income-legend" />Pemasukan</button>
          <button type="button" aria-pressed={visible.expense} onClick={() => setVisible((current) => ({ ...current, expense: !current.expense }))}><i className="expense-legend" />Pengeluaran</button>
          <button type="button" aria-pressed={visible.net} onClick={() => setVisible((current) => ({ ...current, net: !current.net }))}><i className="net-legend" />Selisih</button>
        </div>
      </header>
      {hasTransactions ? (
        <div className="report-chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} barCategoryGap="24%">
              <CartesianGrid vertical={false} stroke="var(--admin-border)" strokeDasharray="3 4" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "var(--admin-muted)", fontSize: 12.5 }} tickMargin={10} minTickGap={18} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--admin-muted)", fontSize: 12.5 }} tickFormatter={formatCompactCurrency} width={56} />
              <Tooltip content={<ReportChartTooltip />} cursor={{ fill: "var(--admin-hover)" }} />
              {visible.income && <Bar dataKey="incomePlot" name="Pemasukan" fill="var(--admin-accent)" radius={[4, 4, 0, 0]} maxBarSize={32} />}
              {visible.expense && <Bar dataKey="expensePlot" name="Pengeluaran" fill="var(--admin-tertiary)" radius={[4, 4, 0, 0]} maxBarSize={32} />}
              {visible.net && <Line dataKey="netPlot" name="Selisih" type="monotone" stroke="var(--admin-success)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState icon={<CalendarDays size={20} strokeWidth={1.75} />} title="Belum ada transaksi di rentang ini" description="Pilih rentang tanggal lain untuk melihat laporan." />
      )}
    </section>
  );
}

function CategoryList({ title, items, type }: { title: string; items: ReportCategory[]; type: "income" | "expense" }) {
  const total = items.reduce((sum, item) => sum + BigInt(item.total), BigInt(0));
  if (!items.length) return <div className="report-category-group"><h4>{title}</h4><p className="report-muted">Belum ada transaksi.</p></div>;
  return (
    <div className="report-category-group">
      <h4>{title}</h4>
      <ul>
        {items.slice(0, 6).map((item) => {
          const percent = total === BigInt(0) ? 0 : Number(BigInt(item.total) * BigInt(10_000) / total) / 100;
          return (
            <li key={`${type}-${item.categoryId}`}>
              <div className="report-category-row"><span>{item.name}</span><strong>{formatCurrency(item.total)}</strong><small>{percent.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%</small></div>
              <div className="report-category-track"><span className={type} style={{ width: `${Math.min(percent, 100)}%` }} /></div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ReportCategoryPanel({ payload }: { payload: ReportPayload | null }) {
  return (
    <section className="admin-panel report-category-panel">
      <header className="report-panel-heading"><div><h3>Rincian per kategori</h3><p>Transaksi dikelompokkan sesuai kategori yang tersedia.</p></div></header>
      <div className="report-category-columns">
        <CategoryList title="Top pemasukan" items={payload?.categories.income ?? []} type="income" />
        <CategoryList title="Top pengeluaran" items={payload?.categories.expense ?? []} type="expense" />
      </div>
      <p className="report-category-note">Skema transaksi saat ini belum menyimpan kategori; data masuk ke “Belum dikategorikan”.</p>
    </section>
  );
}

function ReportInsights({ payload, filters }: { payload: ReportPayload | null; filters: ReportFilters }) {
  const periods = payload?.series ?? [];
  const bestIncome = periods.reduce<ReportPeriod | null>((best, period) => {
    if (!period.transactionCount || BigInt(period.income) === BigInt(0)) return best;
    return !best || BigInt(period.income) > BigInt(best.income) ? period : best;
  }, null);
  const biggestExpense = periods.reduce<ReportPeriod | null>((largest, period) => {
    if (!period.transactionCount || BigInt(period.expense) === BigInt(0)) return largest;
    return !largest || BigInt(period.expense) > BigInt(largest.expense) ? period : largest;
  }, null);
  const dayCount = isValidRange(filters) ? getCalendarDayCount(filters.from, filters.to) : 0;
  const dailyAverage = payload && dayCount ? BigInt(payload.summary.totalIncome) / BigInt(dayCount) : BigInt(0);
  const hasData = Boolean(payload?.summary.transactionCount);
  return (
    <section className="admin-panel report-insights-panel">
      <header className="report-panel-heading"><div><h3>Ringkasan periode</h3><p>Fakta dari transaksi pada rentang terpilih.</p></div></header>
      {hasData ? (
        <ul className="report-insight-list">
          {bestIncome && <li><span>Pemasukan tertinggi</span><strong>{bestIncome.label} · {formatCurrency(bestIncome.income)}</strong></li>}
          {biggestExpense && <li><span>Pengeluaran terbesar</span><strong>{biggestExpense.label} · {formatCurrency(biggestExpense.expense)}</strong></li>}
          <li><span>Rata-rata pemasukan harian</span><strong>{formatCurrency(dailyAverage)}</strong></li>
          <li><span>Periode tercatat</span><strong>{payload?.summary.periodCount} periode</strong></li>
        </ul>
      ) : (
        <div className="report-insights-empty">Insight akan muncul setelah ada transaksi di rentang ini.</div>
      )}
    </section>
  );
}

function SortButton({
  label,
  sortKey,
  state,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  state: SortState;
  onSort: (key: SortKey) => void;
}) {
  return (
    <button
      type="button"
      className="report-sort-button"
      aria-label={`Urutkan berdasarkan ${label}`}
      onClick={() => onSort(sortKey)}
    >
      {label}<ChevronDown size={14} className={state.key === sortKey && state.direction === "asc" ? "ascending" : ""} />
    </button>
  );
}

function ExpandedTransactions({
  filters,
  period,
}: {
  filters: ReportFilters;
  period: ReportPeriod;
}) {
  const from = filters.from > period.periodStart ? filters.from : period.periodStart;
  const to = filters.to < period.periodEnd ? filters.to : period.periodEnd;
  const [payload, setPayload] = useState<TransactionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<ReportTransaction | null>(null);

  const loadPage = useCallback(async (page: number, append: boolean, signal?: AbortSignal) => {
    const query = getApiSearch({ ...filters, from, to }, page, 20);
    const response = await fetch(`/api/reports/transactions?${query}`, { cache: "no-store", signal });
    if (!response.ok) throw new Error(await getErrorMessage(response, "Rincian transaksi gagal dimuat."));
    const data = await response.json() as TransactionPayload;
    setPayload((current) => append && current
      ? { ...data, transactions: [...current.transactions, ...data.transactions] }
      : data);
  }, [filters, from, to]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      void loadPage(1, false, controller.signal)
        .catch((reason: unknown) => {
          if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Rincian transaksi gagal dimuat.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadPage]);

  async function loadMore() {
    if (!payload) return;
    setLoadingMore(true);
    setError("");
    try {
      await loadPage(payload.page + 1, true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Rincian transaksi gagal dimuat.");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="report-expanded-content">
      {loading ? <div className="report-expanded-skeleton"><Skeleton /><Skeleton /><Skeleton /></div> : error ? (
        <div className="report-inline-error" role="alert">{error}</div>
      ) : payload?.transactions.length ? (
        <>
          <div className="report-expanded-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>ID</th>
                  <th>Jenis</th>
                  <th>Kategori</th>
                  <th>Keterangan</th>
                  <th>Nominal</th>
                  <th>Lampiran</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {payload.transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>{formatDateTime(transaction.createdAt)}</td>
                    <td><code>ID-{transaction.id}</code></td>
                    <td><StatusBadge status={transaction.type === "income" ? "Pemasukan" : "Pengeluaran"} /></td>
                    <td>Belum dikategorikan</td>
                    <td>{transaction.description}</td>
                    <td className={`report-money ${transaction.type}`}>
                      {transaction.type === "income" ? "+" : "−"}{formatCurrency(transaction.amount)}
                    </td>
                    <td>{transaction.attachment
                      ? <a href={`/api/v1/finance/attachments/${encodeURIComponent(transaction.attachment)}`} target="_blank" rel="noreferrer">Buka bukti</a>
                      : "—"}</td>
                    <td className="text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingTransaction(transaction)}
                        aria-label={`Edit transaksi ID-${transaction.id}`}
                      >
                        <Pencil size={13} /> Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {payload.hasMore && <Button type="button" variant="outline" size="sm" onClick={() => void loadMore()} disabled={loadingMore}>{loadingMore && <LoaderCircle size={15} className="report-spinner" />}Muat transaksi berikutnya</Button>}

          <EditFinanceDialog
            transaction={editingTransaction}
            open={editingTransaction !== null}
            onOpenChange={(open) => {
              if (!open) setEditingTransaction(null);
            }}
            onSuccess={(updated) => {
              setPayload((current) => {
                if (!current) return current;
                return {
                  ...current,
                  transactions: current.transactions.map((t) =>
                    String(t.id) === String(updated.id)
                      ? {
                          ...t,
                          type: updated.type,
                          amount: String(updated.amount),
                          description: updated.description,
                          attachment: updated.attachment,
                        }
                      : t
                  ),
                };
              });
              setEditingTransaction(null);
            }}
          />
        </>
      ) : (
        <p className="report-muted">Tidak ada transaksi pada periode ini.</p>
      )}
    </div>
  );
}

function ReportPeriodTable({
  payload,
  loading,
  filters,
}: {
  payload: ReportPayload | null;
  loading: boolean;
  filters: ReportFilters;
}) {
  const [sort, setSort] = useState<SortState>({ key: "periodStart", direction: "desc" });
  const [expandedPeriod, setExpandedPeriod] = useState<string | null>(null);
  const series = useMemo(() => [...(payload?.series ?? [])].sort((left, right) => {
    let order = 0;
    if (sort.key === "periodStart") order = left.periodStart.localeCompare(right.periodStart);
    else if (sort.key === "transactionCount") order = left.transactionCount - right.transactionCount;
    else order = BigInt(left[sort.key]) < BigInt(right[sort.key]) ? -1 : BigInt(left[sort.key]) > BigInt(right[sort.key]) ? 1 : 0;
    return sort.direction === "asc" ? order : -order;
  }), [payload?.series, sort]);
  const handleSort = (key: SortKey) => setSort((current) => ({
    key,
    direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
  }));
  const totalIncome = payload?.summary.totalIncome ?? "0";
  const totalExpense = payload?.summary.totalExpense ?? "0";
  const totalNet = payload?.summary.net ?? "0";

  return (
    <section className="admin-panel report-period-panel">
      <header className="report-panel-heading"><div><h3>Rekap per periode</h3><p>Perluas baris untuk melihat transaksi penyusunnya.</p></div></header>
      <div className="report-period-scroll">
        <table className="report-period-table">
          <thead><tr>
            <th aria-sort={sort.key === "periodStart" ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}><SortButton label="Periode" sortKey="periodStart" state={sort} onSort={handleSort} /></th>
            <th aria-sort={sort.key === "income" ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}><SortButton label="Pemasukan" sortKey="income" state={sort} onSort={handleSort} /></th>
            <th aria-sort={sort.key === "expense" ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}><SortButton label="Pengeluaran" sortKey="expense" state={sort} onSort={handleSort} /></th>
            <th aria-sort={sort.key === "net" ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}><SortButton label="Selisih" sortKey="net" state={sort} onSort={handleSort} /></th>
            <th aria-sort={sort.key === "transactionCount" ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}><SortButton label="Jumlah transaksi" sortKey="transactionCount" state={sort} onSort={handleSort} /></th>
          </tr></thead>
          <tbody>
            {loading ? Array.from({ length: 5 }, (_, index) => <tr key={index}><td colSpan={5}><Skeleton className="report-row-skeleton" /></td></tr>) : series.length ? series.map((period) => {
              const isExpanded = expandedPeriod === period.periodStart;
              return (
                <FragmentPeriodRow
                  key={period.periodStart}
                  period={period}
                  isExpanded={isExpanded}
                  filters={filters}
                  onToggle={() => setExpandedPeriod((current) => current === period.periodStart ? null : period.periodStart)}
                />
              );
            }) : (
              <tr><td colSpan={5}><EmptyState icon={<Wallet size={20} strokeWidth={1.75} />} title="Belum ada transaksi di rentang ini" description="Pilih rentang tanggal lain untuk melihat laporan." /></td></tr>
            )}
          </tbody>
          {!loading && series.length > 0 && <tfoot><tr><th>Total</th><td>{formatCurrency(totalIncome)}</td><td>{formatCurrency(totalExpense)}</td><td className={BigInt(totalNet) < BigInt(0) ? "negative" : ""}>{formatCurrency(totalNet)}</td><td>{payload?.summary.transactionCount ?? 0}</td></tr></tfoot>}
        </table>
      </div>
    </section>
  );
}

function FragmentPeriodRow({
  period,
  isExpanded,
  filters,
  onToggle,
}: {
  period: ReportPeriod;
  isExpanded: boolean;
  filters: ReportFilters;
  onToggle: () => void;
}) {
  return (
    <>
      <tr className="report-period-row">
        <th scope="row"><button type="button" className="report-expand-button" aria-expanded={isExpanded} onClick={onToggle}>{isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}{period.label}</button></th>
        <td>{formatCurrency(period.income)}</td>
        <td>{formatCurrency(period.expense)}</td>
        <td className={BigInt(period.net) < BigInt(0) ? "negative" : ""}>{formatCurrency(period.net)}</td>
        <td>{period.transactionCount}</td>
      </tr>
      {isExpanded && <tr className="report-period-details"><td colSpan={5}><ExpandedTransactions filters={filters} period={period} /></td></tr>}
    </>
  );
}

export function AdminReports() {
  const [filters, setFilters] = useState<ReportFilters>(() => defaultFilters("month"));
  const [ready, setReady] = useState(false);
  const [payload, setPayload] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [includeTransactions, setIncludeTransactions] = useState(true);
  const [includeCategories, setIncludeCategories] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [toast, setToast] = useState("");
  const apiQuery = getApiSearch(filters);
  const rangeValid = isValidRange(filters);

  useEffect(() => {
    const syncFromLocation = () => setFilters(parseFiltersFromUrl());
    const timer = window.setTimeout(() => {
      syncFromLocation();
      setReady(true);
    }, 0);
    window.addEventListener("popstate", syncFromLocation);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", syncFromLocation);
    };
  }, []);

  useEffect(() => {
    if (!ready || !rangeValid) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      setPayload(null);
      void fetch(`/api/reports?${apiQuery}`, { cache: "no-store", signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error(await getErrorMessage(response, "Laporan gagal dimuat."));
          return response.json() as Promise<ReportPayload>;
        })
        .then(setPayload)
        .catch((reason: unknown) => {
          if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Laporan gagal dimuat.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [apiQuery, rangeValid, ready]);

  useEffect(() => {
    if (ready) syncFiltersToUrl(filters);
  }, [filters, ready]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function updateGranularity(granularity: ReportGranularity) {
    const defaults = defaultFilters(granularity);
    setFilters((current) => ({ ...defaults, type: current.type, categoryIds: current.categoryIds }));
  }

  function updatePreset(preset: Preset) {
    if (preset === "custom") {
      setFilters((current) => ({ ...current, preset }));
      return;
    }
    setFilters((current) => ({ ...current, ...presetRange(preset, jakartaToday()), preset }));
  }

  function resetFilters() {
    setFilters(defaultFilters("month"));
  }

  async function exportReport() {
    setExporting(true);
    setExportError("");
    try {
      const response = await fetch(`/api/reports/export?${apiQuery}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeTransactions, includeCategories }),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response, "Ekspor laporan gagal."));
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const encodedFilename = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
      const plainFilename = /filename="([^"]+)"/i.exec(disposition)?.[1];
      const filename = encodedFilename ? decodeURIComponent(encodedFilename) : plainFilename ?? "laporan-keuangan.xlsx";
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(objectUrl);
      setExportOpen(false);
      setToast(`File ${filename} berhasil diunduh.`);
    } catch (reason) {
      setExportError(reason instanceof Error ? reason.message : "Ekspor laporan gagal. Coba lagi.");
    } finally {
      setExporting(false);
    }
  }

  const defaultReset = !isReportFiltersDefault(filters);
  const reportDateLabel = isValidRange(filters) ? `${formatDate(filters.from)} – ${formatDate(filters.to)}` : "Rentang tanggal belum lengkap";
  const topTransactionCount = payload?.summary.transactionCount ?? 0;
  const filtersLabel = [
    filters.type === "income" ? "Pemasukan" : filters.type === "expense" ? "Pengeluaran" : "Semua tipe",
    filters.categoryIds.length ? "Belum dikategorikan" : "Semua kategori",
  ].join(" · ");

  return (
    <section className="admin-report-section" aria-label="Laporan keuangan">
      <PageHeader
        breadcrumb="Keuangan"
        title="Laporan"
        description="Rekap pemasukan dan pengeluaran berdasarkan transaksi yang sudah dicatat."
        actions={
        <Dialog open={exportOpen} onOpenChange={(open) => { setExportOpen(open); if (!open) setExportError(""); }}>
          <DialogTrigger render={<Button type="button" variant="outline" className="report-export-button" disabled={!payload || loading || !rangeValid} />}>
            <Download size={16} strokeWidth={1.75} />Ekspor
          </DialogTrigger>
          <DialogContent className="report-export-dialog">
            <DialogHeader>
              <DialogTitle>Ekspor laporan Excel</DialogTitle>
              <DialogDescription>File berisi rekap berdasarkan filter laporan saat ini.</DialogDescription>
            </DialogHeader>
            <dl className="report-export-summary">
              <div><dt>Rentang tanggal</dt><dd>{reportDateLabel}</dd></div>
              <div><dt>Granularitas</dt><dd>{GRANULARITIES.find((item) => item.value === filters.granularity)?.label}</dd></div>
              <div><dt>Filter aktif</dt><dd>{filtersLabel}</dd></div>
              <div><dt>Perkiraan transaksi</dt><dd>{topTransactionCount.toLocaleString("id-ID")} baris</dd></div>
            </dl>
            <div className="report-export-options">
              <label><Checkbox checked={includeTransactions} onCheckedChange={(checked) => setIncludeTransactions(checked === true)} />Sertakan sheet Transaksi (detail)</label>
              <label><Checkbox checked={includeCategories} onCheckedChange={(checked) => setIncludeCategories(checked === true)} />Sertakan rekap per kategori</label>
            </div>
            {exportError && <p className="report-inline-error" role="alert">{exportError}</p>}
            <DialogFooter className="report-export-footer">
              <Button type="button" variant="outline" onClick={() => setExportOpen(false)} disabled={exporting}>Batal</Button>
              <Button type="button" className="report-primary-button" onClick={() => void exportReport()} disabled={exporting || !payload}>
                {exporting ? <><LoaderCircle size={16} className="report-spinner" />Menyiapkan file...</> : exportError ? <><RotateCcw size={15} />Coba lagi</> : <><FileSpreadsheet size={16} />Unduh .xlsx</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        }
      />

      <div className="report-toolbar" aria-label="Filter laporan">
        <div className="report-granularity-wrap">
          <span className="report-control-label">Tampilkan per</span>
          <div className="report-granularity" role="group" aria-label="Granularitas laporan">
            {GRANULARITIES.map((item) => (
              <button key={item.value} type="button" aria-pressed={filters.granularity === item.value} onClick={() => updateGranularity(item.value)}>{item.label}</button>
            ))}
          </div>
        </div>
        <label className="report-select-control"><span className="report-control-label">Rentang</span><select value={filters.preset} onChange={(event) => updatePreset(event.target.value as Preset)} aria-label="Preset rentang tanggal">{PRESETS.map((preset) => <option key={preset.value} value={preset.value}>{preset.label}</option>)}</select></label>
        {filters.preset === "custom" && (
          <div className="report-date-range">
            <label><span className="report-control-label">Dari</span><input type="date" value={filters.from} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value, preset: "custom" }))} aria-label="Tanggal mulai laporan" /></label>
            <label><span className="report-control-label">Sampai</span><input type="date" value={filters.to} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value, preset: "custom" }))} aria-label="Tanggal akhir laporan" /></label>
          </div>
        )}
        <label className="report-select-control"><span className="report-control-label">Jenis transaksi</span><select value={filters.type} onChange={(event) => setFilters((current) => ({ ...current, type: event.target.value as ReportType }))} aria-label="Filter jenis transaksi"><option value="all">Semua</option><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option></select></label>
        <details className="report-category-filter">
          <summary><span>Kategori ({filters.categoryIds.length})</span><ChevronDown size={14} /></summary>
          <div role="group" aria-label="Filter kategori laporan">
            <label><Checkbox checked={filters.categoryIds.includes("uncategorized")} onCheckedChange={(checked) => setFilters((current) => ({ ...current, categoryIds: checked === true ? ["uncategorized"] : [] }))} />Belum dikategorikan</label>
          </div>
        </details>
        {defaultReset && <Button type="button" variant="ghost" size="sm" className="report-reset-button" onClick={resetFilters}><RotateCcw size={14} />Reset</Button>}
      </div>

      {!rangeValid && <div className="report-inline-error" role="alert">Tanggal akhir harus sama dengan atau setelah tanggal awal.</div>}
      {error && <div className="report-inline-error" role="alert">{error}</div>}

      {rangeValid && loading && !payload ? (
        <div className="report-kpi-grid"><Skeleton className="report-kpi-skeleton report-kpi-skeleton-primary" /><Skeleton className="report-kpi-skeleton" /><Skeleton className="report-kpi-skeleton" /><Skeleton className="report-kpi-skeleton" /></div>
      ) : rangeValid && payload ? (
        <>
          <div className="report-kpi-grid">
            <ReportKpi label="Selisih bersih" value={formatCurrency(payload.summary.net)} comparison={payload.summary.comparison.net} important negative={BigInt(payload.summary.net) < BigInt(0)} detail="Pemasukan dikurangi pengeluaran" />
            <ReportKpi label="Total pemasukan" value={formatCurrency(payload.summary.totalIncome)} comparison={payload.summary.comparison.income} />
            <ReportKpi label="Total pengeluaran" value={formatCurrency(payload.summary.totalExpense)} comparison={payload.summary.comparison.expense} inverseDelta />
            <ReportKpi label="Jumlah transaksi" value={payload.summary.transactionCount.toLocaleString("id-ID")} detail={`Rata-rata selisih ${formatCurrency(payload.summary.averageNetPerPeriod)} per periode`} />
          </div>
          <ReportTrendChart series={payload.series} loading={loading} />
          <div className="report-category-insight-grid">
            {loading ? <><Skeleton className="report-summary-skeleton" /><Skeleton className="report-summary-skeleton" /></> : <><ReportCategoryPanel payload={payload} />            <ReportInsights payload={payload} filters={filters} /></>}
          </div>
          <ReportPeriodTable payload={payload} loading={loading} filters={filters} />
        </>
      ) : !loading && !error ? (
        <div className="report-empty-loading"><EmptyState icon={<Wallet size={20} strokeWidth={1.75} />} title="Laporan belum tersedia" description="Atur rentang tanggal untuk memuat ringkasan transaksi." /></div>
      ) : null}
      {toast && <div className="report-toast" role="status"><Check size={16} strokeWidth={1.75} />{toast}</div>}
    </section>
  );
}
