"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/admin-ui";
import {
  addDaysYmd,
  buildThreeDayCycles,
  calculateIncomeDistribution,
  diffDaysYmd,
  findCycleForDate,
  formatCycleRangeLabel,
  formatDateIdShort,
  formatDateIdWithDay,
  getCyclePastelColor,
  getJakartaNowParts,
  getThreeDayWindow,
  isValidYmd,
  type IncomeMemberInput,
  type ThreeDayCycleGroup,
} from "@/lib/tefa-petugas";

export interface Officer {
  id: number;
  name: string;
  classUnit: string;
  phone: string;
  createdAt: string;
}

export type AttendanceStatus = "hadir" | "izin" | "sakit" | "alfa";

export interface AttendanceRecord {
  id: number;
  officerName: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  notes: string;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CycleState {
  jakartaToday: string;
  jakartaHour: number;
  cycleStartDate: string;
  cycleEndDate: string;
  nextResetDate: string;
  resetHourWib: number;
  lastResetAt: string;
  wasAutoReset: boolean;
}

export interface IncomeMemberRecord {
  id: number;
  periodId: number;
  officerName: string;
  daysPresent: number;
  totalDays: number;
  performancePercent: number;
  capitalAmount: number;
  weightedScore: number;
  profitShare: number;
  totalIncome: number;
}

export interface IncomePeriodRecord {
  id: number;
  periodStart: string;
  periodEnd: string;
  netBalance: number;
  totalCapital: number;
  totalDistributed: number;
  notes: string;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
  members: IncomeMemberRecord[];
}

interface AdminPetugasProps {
  currentUser?: {
    username: string;
    role: "superadmin" | "admin_tefa" | "admin";
    className?: string;
  } | null;
  mode?: "absensi" | "laporan" | "income";
  initialIncomePeriod?: { start: string; end: string } | null;
  onOpenIncomePage?: (start: string, end: string) => void;
}

type PetugasTab = "absensi" | "laporan" | "income" | "petugas";
type RecapGranularity = "cycle3" | "day" | "month";
type RecapPreset =
  | "all"
  | "activeCycle"
  | "last7"
  | "last30"
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "custom";

interface RecapRow {
  key: string;
  label: string;
  periodStart: string;
  periodEnd: string;
  cycle?: ThreeDayCycleGroup | null;
  officerCount: number;
  hadir: number;
  izin: number;
  sakit: number;
  alfa: number;
  total: number;
  rate: number;
  items: AttendanceRecord[];
  incomePeriod?: IncomePeriodRecord | null;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount || 0));
}

function monthStart(ymd: string): string {
  return `${ymd.slice(0, 7)}-01`;
}

function monthEnd(ymd: string): string {
  const [y, m] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return d.toLocaleDateString("id-ID", { timeZone: "UTC", month: "long", year: "numeric" });
}

function statusBadgeStyle(status: AttendanceStatus) {
  switch (status) {
    case "hadir":
      return { backgroundColor: "#DCFCE7", color: "#166534", borderColor: "#BBF7D0", label: "Hadir" };
    case "izin":
      return { backgroundColor: "#E0F2FE", color: "#075985", borderColor: "#BAE6FD", label: "Izin" };
    case "sakit":
      return { backgroundColor: "#FEF3C7", color: "#92400E", borderColor: "#FDE68A", label: "Sakit" };
    case "alfa":
      return { backgroundColor: "#FEE2E2", color: "#991B1B", borderColor: "#FECACA", label: "Alfa" };
  }
}

export function AdminPetugasView({
  currentUser,
  mode = "absensi",
  initialIncomePeriod,
  onOpenIncomePage,
}: AdminPetugasProps) {
  const [activeTab, setActiveTab] = useState<PetugasTab>(mode);
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [incomePeriods, setIncomePeriods] = useState<IncomePeriodRecord[]>([]);
  const [cycleState, setCycleState] = useState<CycleState>(() => {
    const today = getJakartaNowParts().dateStr;
    return {
      jakartaToday: today,
      jakartaHour: getJakartaNowParts().hour,
      cycleStartDate: today,
      cycleEndDate: addDaysYmd(today, 2),
      nextResetDate: addDaysYmd(today, 3),
      resetHourWib: 14,
      lastResetAt: "",
      wasAutoReset: false,
    };
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resettingCycle, setResettingCycle] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    setActiveTab(mode);
  }, [mode]);

  useEffect(() => {
    if (mode === "income" && initialIncomePeriod) {
      setIncomeStart(initialIncomePeriod.start);
      setIncomeEnd(initialIncomePeriod.end);
    }
  }, [mode, initialIncomePeriod]);

  const threeDays = useMemo(() => {
    return getThreeDayWindow(cycleState.cycleStartDate);
  }, [cycleState.cycleStartDate]);

  const [attendanceDraft, setAttendanceDraft] = useState<
    Record<string, { status: AttendanceStatus; notes: string }>
  >({});

  // Add Officer Form State
  const [newOfficerName, setNewOfficerName] = useState("");
  const [newOfficerClass, setNewOfficerClass] = useState(currentUser?.className || "TEFA RPL & TKJ");
  const [newOfficerPhone, setNewOfficerPhone] = useState("");
  const [addingOfficer, setAddingOfficer] = useState(false);

  // Rekap & Laporan Filters (mirroring AdminReports)
  const [granularity, setGranularity] = useState<RecapGranularity>("cycle3");
  const [preset, setPreset] = useState<RecapPreset>("all");
  const [filterFrom, setFilterFrom] = useState<string>("");
  const [filterTo, setFilterTo] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);

  // Excel Export Dialog State
  const [exportOpen, setExportOpen] = useState(false);
  const [includeAttendanceDetail, setIncludeAttendanceDetail] = useState(true);
  const [includeIncomeSheet, setIncludeIncomeSheet] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  // Income Petugas Calculator State
  const [incomeStart, setIncomeStart] = useState<string>("");
  const [incomeEnd, setIncomeEnd] = useState<string>("");
  const [incomeNetInput, setIncomeNetInput] = useState<string>("200000");
  const [incomeNotes, setIncomeNotes] = useState<string>("");
  const [incomeRows, setIncomeRows] = useState<IncomeMemberInput[]>([]);
  const [savingIncome, setSavingIncome] = useState(false);
  const [manualOfficerName, setManualOfficerName] = useState("");
  const [expandedIncomeId, setExpandedIncomeId] = useState<number | null>(null);

  const buildDraftFromLoaded = useCallback(
    (loadedOfficers: Officer[], loadedAttendance: AttendanceRecord[], days: string[]) => {
      const draft: Record<string, { status: AttendanceStatus; notes: string }> = {};
      for (const off of loadedOfficers) {
        for (const day of days) {
          const match = loadedAttendance.find(
            (a) => a.officerName === off.name && a.date === day
          );
          draft[`${off.name}_${day}`] = {
            status: match ? match.status : "hadir",
            notes: match ? match.notes : "",
          };
        }
      }
      setAttendanceDraft(draft);
    },
    []
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/petugas", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal mengambil data petugas dan absensi");
      const data = (await res.json()) as {
        officers?: Officer[];
        attendance?: AttendanceRecord[];
        incomePeriods?: IncomePeriodRecord[];
        cycleState?: CycleState;
      };
      const loadedOfficers = data.officers || [];
      const loadedAttendance = data.attendance || [];
      const loadedIncome = data.incomePeriods || [];
      const loadedCycle = data.cycleState;

      setOfficers(loadedOfficers);
      setAttendance(loadedAttendance);
      setIncomePeriods(loadedIncome);
      if (loadedCycle) {
        setCycleState(loadedCycle);
        const days = getThreeDayWindow(loadedCycle.cycleStartDate);
        const draftDays = days.includes(loadedCycle.jakartaToday)
          ? days
          : [...days, loadedCycle.jakartaToday];
        buildDraftFromLoaded(loadedOfficers, loadedAttendance, draftDays);
        setIncomeStart((prev) => prev || loadedCycle.cycleStartDate);
        setIncomeEnd((prev) => prev || loadedCycle.cycleEndDate);
        if (loadedCycle.wasAutoReset) {
          setNotice({
            type: "success",
            message: `Daftar petugas di-reset otomatis pukul 14:00 WIB untuk siklus 3 hari baru (${formatCycleRangeLabel(loadedCycle.cycleStartDate, loadedCycle.cycleEndDate)}).`,
          });
        }
      }
    } catch (err) {
      setNotice({
        type: "error",
        message: err instanceof Error ? err.message : "Terjadi kesalahan",
      });
    } finally {
      setLoading(false);
    }
  }, [buildDraftFromLoaded]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const threeDayCycles = useMemo(() => {
    return buildThreeDayCycles(
      attendance.map((a) => a.date),
      cycleState.cycleStartDate,
      incomePeriods.map((p) => ({ periodStart: p.periodStart, periodEnd: p.periodEnd }))
    );
  }, [attendance, cycleState.cycleStartDate, incomePeriods]);

  const activeCycleGroup = useMemo(() => {
    return (
      threeDayCycles.find((c) => c.cycleStart === cycleState.cycleStartDate) || {
        cycleIndex: 0,
        cycleStart: cycleState.cycleStartDate,
        cycleEnd: cycleState.cycleEndDate,
        label: formatCycleRangeLabel(cycleState.cycleStartDate, cycleState.cycleEndDate),
        dates: threeDays,
        color: getCyclePastelColor(0),
      }
    );
  }, [threeDayCycles, cycleState.cycleStartDate, cycleState.cycleEndDate, threeDays]);

  const populateIncomePeriod = useCallback(
    (
      start: string,
      end: string,
      allAtt: AttendanceRecord[],
      allOff: Officer[],
      allInc: IncomePeriodRecord[]
    ) => {
      if (!isValidYmd(start) || !isValidYmd(end) || start > end) return;

      const existing = allInc.find((p) => p.periodStart === start && p.periodEnd === end);
      const periodAttendance = allAtt.filter((a) => a.date >= start && a.date <= end);

      const officerNamesSet = new Set<string>();
      for (const a of periodAttendance) officerNamesSet.add(a.officerName);
      if (end >= cycleState.cycleStartDate) {
        for (const o of allOff) officerNamesSet.add(o.name);
      }
      if (existing) {
        for (const m of existing.members) officerNamesSet.add(m.officerName);
      }

      const sortedNames = Array.from(officerNamesSet).sort((a, b) => a.localeCompare(b));

      if (existing) {
        setIncomeNetInput(String(existing.netBalance));
        setIncomeNotes(existing.notes || "");
      } else {
        setIncomeNotes(`TEFA ${formatCycleRangeLabel(start, end)}`);
      }

      const rows: IncomeMemberInput[] = sortedNames.map((name) => {
        const hadirCount = periodAttendance.filter(
          (a) => a.officerName === name && a.status === "hadir"
        ).length;
        const savedMember = existing?.members.find((m) => m.officerName === name);
        return {
          officerName: name,
          daysPresent: savedMember ? savedMember.daysPresent : hadirCount,
          performancePercent: savedMember ? savedMember.performancePercent : 100,
          capitalAmount: savedMember ? savedMember.capitalAmount : 0,
        };
      });

      setIncomeRows(rows);
    },
    [cycleState.cycleStartDate]
  );

  useEffect(() => {
    if (!loading && incomeStart && incomeEnd) {
      populateIncomePeriod(incomeStart, incomeEnd, attendance, officers, incomePeriods);
    }
  }, [loading, incomeStart, incomeEnd, attendance, officers, incomePeriods, populateIncomePeriod]);

  const effectiveRange = useMemo<{ from: string; to: string }>(() => {
    const today = cycleState.jakartaToday;
    const year = Number(today.slice(0, 4));
    if (preset === "all") return { from: "", to: "" };
    if (preset === "activeCycle") {
      return { from: cycleState.cycleStartDate, to: cycleState.cycleEndDate };
    }
    if (preset === "last7") return { from: addDaysYmd(today, -6), to: today };
    if (preset === "last30") return { from: addDaysYmd(today, -29), to: today };
    if (preset === "thisMonth") return { from: monthStart(today), to: today };
    if (preset === "lastMonth") {
      const prev = addDaysYmd(monthStart(today), -1);
      return { from: monthStart(prev), to: monthEnd(prev) };
    }
    if (preset === "thisYear") return { from: `${year}-01-01`, to: today };
    return { from: filterFrom, to: filterTo };
  }, [preset, filterFrom, filterTo, cycleState.jakartaToday, cycleState.cycleStartDate, cycleState.cycleEndDate]);

  const isCustomRangeInvalid =
    preset === "custom" &&
    Boolean(effectiveRange.from && effectiveRange.to && effectiveRange.from > effectiveRange.to);

  const filteredAttendance = useMemo(() => {
    return attendance.filter((item) => {
      if (effectiveRange.from && item.date < effectiveRange.from) return false;
      if (effectiveRange.to && item.date > effectiveRange.to) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (searchKeyword.trim()) {
        const kw = searchKeyword.trim().toLowerCase();
        if (
          !item.officerName.toLowerCase().includes(kw) &&
          !item.notes.toLowerCase().includes(kw)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [attendance, effectiveRange, statusFilter, searchKeyword]);

  const recapSummary = useMemo(() => {
    let hadir = 0;
    let izin = 0;
    let sakit = 0;
    let alfa = 0;
    for (const item of filteredAttendance) {
      if (item.status === "hadir") hadir++;
      else if (item.status === "izin") izin++;
      else if (item.status === "sakit") sakit++;
      else if (item.status === "alfa") alfa++;
    }
    const total = hadir + izin + sakit + alfa;
    const rate = total > 0 ? Math.round((hadir / total) * 100) : 0;
    return { hadir, izin, sakit, alfa, total, rate };
  }, [filteredAttendance]);

  const recapRows = useMemo<RecapRow[]>(() => {
    if (granularity === "cycle3") {
      const groups = new Map<string, { cycle: ThreeDayCycleGroup; items: AttendanceRecord[] }>();
      for (const c of threeDayCycles) {
        const inRange =
          (!effectiveRange.from || c.cycleEnd >= effectiveRange.from) &&
          (!effectiveRange.to || c.cycleStart <= effectiveRange.to);
        if (!inRange) continue;
        groups.set(c.cycleStart, { cycle: c, items: [] });
      }
      for (const item of filteredAttendance) {
        const cycle = findCycleForDate(item.date, threeDayCycles);
        if (!cycle) continue;
        const entry = groups.get(cycle.cycleStart);
        if (entry) entry.items.push(item);
      }

      const rows: RecapRow[] = [];
      for (const { cycle, items } of groups.values()) {
        const income = incomePeriods.find(
          (p) => p.periodStart === cycle.cycleStart && p.periodEnd === cycle.cycleEnd
        );
        if (items.length === 0 && !income) continue;
        const uniqueOfficers = new Set(items.map((i) => i.officerName));
        const hadir = items.filter((i) => i.status === "hadir").length;
        const izin = items.filter((i) => i.status === "izin").length;
        const sakit = items.filter((i) => i.status === "sakit").length;
        const alfa = items.filter((i) => i.status === "alfa").length;
        const total = items.length;
        rows.push({
          key: `cycle_${cycle.cycleStart}`,
          label: `Siklus #${cycle.cycleIndex + 1} · ${cycle.label}`,
          periodStart: cycle.cycleStart,
          periodEnd: cycle.cycleEnd,
          cycle,
          officerCount: uniqueOfficers.size || income?.members.length || 0,
          hadir,
          izin,
          sakit,
          alfa,
          total,
          rate: total > 0 ? Math.round((hadir / total) * 100) : 0,
          items: items.sort((a, b) => a.date.localeCompare(b.date) || a.officerName.localeCompare(b.officerName)),
          incomePeriod: income ?? null,
        });
      }
      return rows.sort((a, b) => b.periodStart.localeCompare(a.periodStart));
    }

    if (granularity === "day") {
      const byDay = new Map<string, AttendanceRecord[]>();
      for (const item of filteredAttendance) {
        const list = byDay.get(item.date) ?? [];
        list.push(item);
        byDay.set(item.date, list);
      }
      return Array.from(byDay.entries())
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([date, items]) => {
          const cycle = findCycleForDate(date, threeDayCycles);
          const hadir = items.filter((i) => i.status === "hadir").length;
          const izin = items.filter((i) => i.status === "izin").length;
          const sakit = items.filter((i) => i.status === "sakit").length;
          const alfa = items.filter((i) => i.status === "alfa").length;
          const total = items.length;
          return {
            key: `day_${date}`,
            label: formatDateIdWithDay(date),
            periodStart: date,
            periodEnd: date,
            cycle,
            officerCount: new Set(items.map((i) => i.officerName)).size,
            hadir,
            izin,
            sakit,
            alfa,
            total,
            rate: total > 0 ? Math.round((hadir / total) * 100) : 0,
            items: items.sort((a, b) => a.officerName.localeCompare(b.officerName)),
            incomePeriod: null,
          };
        });
    }

    const byMonth = new Map<string, AttendanceRecord[]>();
    for (const item of filteredAttendance) {
      const ym = item.date.slice(0, 7);
      const list = byMonth.get(ym) ?? [];
      list.push(item);
      byMonth.set(ym, list);
    }
    return Array.from(byMonth.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([ym, items]) => {
        const hadir = items.filter((i) => i.status === "hadir").length;
        const izin = items.filter((i) => i.status === "izin").length;
        const sakit = items.filter((i) => i.status === "sakit").length;
        const alfa = items.filter((i) => i.status === "alfa").length;
        const total = items.length;
        return {
          key: `month_${ym}`,
          label: monthLabel(ym),
          periodStart: `${ym}-01`,
          periodEnd: monthEnd(`${ym}-01`),
          cycle: null,
          officerCount: new Set(items.map((i) => i.officerName)).size,
          hadir,
          izin,
          sakit,
          alfa,
          total,
          rate: total > 0 ? Math.round((hadir / total) * 100) : 0,
          items: items.sort((a, b) => b.date.localeCompare(a.date) || a.officerName.localeCompare(b.officerName)),
          incomePeriod: null,
        };
      });
  }, [granularity, threeDayCycles, effectiveRange, filteredAttendance, incomePeriods]);

  const incomeTotalDays = useMemo(() => {
    if (!isValidYmd(incomeStart) || !isValidYmd(incomeEnd) || incomeStart > incomeEnd) return 3;
    return Math.max(1, diffDaysYmd(incomeStart, incomeEnd) + 1);
  }, [incomeStart, incomeEnd]);

  const incomeCalc = useMemo(() => {
    const parsedNet = Number(incomeNetInput.replace(/[^\d]/g, "")) || 0;
    return calculateIncomeDistribution(parsedNet, incomeTotalDays, incomeRows);
  }, [incomeNetInput, incomeTotalDays, incomeRows]);

  const handleAddOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfficerName.trim()) return;
    setAddingOfficer(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/petugas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_officer",
          name: newOfficerName.trim(),
          classUnit: newOfficerClass.trim(),
          phone: newOfficerPhone.trim(),
        }),
      });
      const data = (await res.json()) as { officer?: Officer; error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menambahkan petugas");
      setNewOfficerName("");
      setNewOfficerPhone("");
      setNotice({ type: "success", message: `Petugas "${data.officer?.name}" berhasil ditambahkan!` });
      await fetchData();
    } catch (err) {
      setNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal menambahkan petugas" });
    } finally {
      setAddingOfficer(false);
    }
  };

  const handleDeleteOfficer = async (id: number, name: string) => {
    if (!confirm(`Hapus petugas "${name}" dari daftar aktif? (Riwayat absensi & income tetap tersimpan)`)) return;
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/petugas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_officer", id }),
      });
      if (!res.ok) throw new Error("Gagal menghapus petugas");
      setNotice({ type: "success", message: `Petugas "${name}" dihapus dari daftar aktif.` });
      await fetchData();
    } catch (err) {
      setNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal menghapus petugas" });
    }
  };

  const handleResetCycleNow = async () => {
    if (
      !confirm(
        "Reset daftar petugas aktif sekarang dan mulai siklus 3 hari baru mulai hari ini?\n\nRiwayat absensi dan laporan income sebelumnya tetap aman tersimpan."
      )
    ) {
      return;
    }
    setResettingCycle(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/petugas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_cycle_now" }),
      });
      const data = (await res.json()) as { cycleState?: CycleState; error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal mereset siklus petugas");
      setNotice({
        type: "success",
        message: "Daftar petugas berhasil di-reset dan siklus 3 hari baru telah dimulai.",
      });
      await fetchData();
    } catch (err) {
      setNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal mereset siklus" });
    } finally {
      setResettingCycle(false);
    }
  };

  const handleSaveTodayAttendance = async () => {
    const todayWib = cycleState.jakartaToday;
    setSaving(true);
    setNotice(null);
    try {
      const recordsToSave: Array<{
        officerName: string;
        date: string;
        status: AttendanceStatus;
        notes?: string;
      }> = [];

      for (const off of officers) {
        const item = attendanceDraft[`${off.name}_${todayWib}`];
        recordsToSave.push({
          officerName: off.name,
          date: todayWib,
          status: item ? item.status : "hadir",
          notes: item ? item.notes : "",
        });
      }

      if (recordsToSave.length === 0) {
        throw new Error("Belum ada petugas aktif untuk diabsen.");
      }

      const res = await fetch("/api/v1/admin/petugas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_attendance",
          records: recordsToSave,
        }),
      });
      const result = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(result.error || "Gagal menyimpan absensi");

      setNotice({
        type: "success",
        message: `Absensi hari ini (${formatDateIdShort(todayWib)}) berhasil disimpan!`,
      });
      await fetchData();
    } catch (err) {
      setNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal menyimpan absensi" });
    } finally {
      setSaving(false);
    }
  };

  const setAllTodayStatus = (status: AttendanceStatus) => {
    const todayWib = cycleState.jakartaToday;
    setAttendanceDraft((prev) => {
      const next = { ...prev };
      for (const off of officers) {
        const key = `${off.name}_${todayWib}`;
        next[key] = {
          status,
          notes: prev[key]?.notes || "",
        };
      }
      return next;
    });
  };

  const handleSaveIncome = async () => {
    if (!isValidYmd(incomeStart) || !isValidYmd(incomeEnd) || incomeStart > incomeEnd) {
      setNotice({ type: "error", message: "Rentang tanggal periode income tidak valid." });
      return;
    }
    if (incomeRows.length === 0) {
      setNotice({ type: "error", message: "Minimal harus ada 1 petugas pada perhitungan income." });
      return;
    }

    setSavingIncome(true);
    setNotice(null);
    try {
      const netBalance = Number(incomeNetInput.replace(/[^\d]/g, "")) || 0;
      const res = await fetch("/api/v1/admin/petugas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_income",
          periodStart: incomeStart,
          periodEnd: incomeEnd,
          netBalance,
          notes: incomeNotes,
          members: incomeRows,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan perhitungan income.");
      setNotice({
        type: "success",
        message: `Laporan income periode ${formatCycleRangeLabel(incomeStart, incomeEnd)} berhasil disimpan!`,
      });
      await fetchData();
    } catch (err) {
      setNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal menyimpan income" });
    } finally {
      setSavingIncome(false);
    }
  };

  const handleDeleteIncomePeriod = async (id: number, label: string) => {
    if (!confirm(`Hapus laporan income periode "${label}"?`)) return;
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/petugas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_income", id }),
      });
      if (!res.ok) throw new Error("Gagal menghapus periode income.");
      setNotice({ type: "success", message: `Periode income "${label}" dihapus.` });
      await fetchData();
    } catch (err) {
      setNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal menghapus income" });
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    setExportError("");
    try {
      const res = await fetch("/api/v1/admin/petugas/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: effectiveRange.from || undefined,
          to: effectiveRange.to || undefined,
          statusFilter,
          searchKeyword,
          includeAttendanceDetail,
          includeIncomeSheet,
        }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errData?.error || "Gagal mengekspor laporan Excel.");
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const encodedFilename = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
      const plainFilename = /filename="([^"]+)"/i.exec(disposition)?.[1];
      const filename = encodedFilename
        ? decodeURIComponent(encodedFilename)
        : plainFilename ?? "laporan-petugas-tefa.xlsx";
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(objectUrl);
      setExportOpen(false);
      setNotice({ type: "success", message: `File ${filename} berhasil diunduh.` });
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Gagal mengekspor Excel.");
    } finally {
      setExporting(false);
    }
  };

  const handleIncomeEnterKey = (e: React.KeyboardEvent<HTMLInputElement>, nextId: string) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const nextEl = document.getElementById(nextId);
      if (nextEl) {
        nextEl.focus();
      } else {
        e.currentTarget.blur();
      }
    }
  };

  const todayInCycle = threeDays.includes(cycleState.jakartaToday);
  const absensiColumns = useMemo(() => {
    if (todayInCycle) return threeDays;
    return [...threeDays, cycleState.jakartaToday];
  }, [threeDays, todayInCycle, cycleState.jakartaToday]);

  const jumpToIncomePeriod = (start: string, end: string) => {
    if (mode !== "income" && onOpenIncomePage) {
      onOpenIncomePage(start, end);
      return;
    }
    setIncomeStart(start);
    setIncomeEnd(end);
    populateIncomePeriod(start, end, attendance, officers, incomePeriods);
    setActiveTab("income");
  };

  const resetRecapFilters = () => {
    setGranularity("cycle3");
    setPreset("all");
    setFilterFrom("");
    setFilterTo("");
    setStatusFilter("all");
    setSearchKeyword("");
  };

  const hasNonDefaultFilters =
    granularity !== "cycle3" ||
    preset !== "all" ||
    statusFilter !== "all" ||
    searchKeyword.trim() !== "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      {/* Active 3-Day Cycle Banner */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          padding: "12px 16px",
          borderRadius: "10px",
          backgroundColor: activeCycleGroup.color.bgHex,
          border: `1px solid ${activeCycleGroup.color.borderHex}`,
          color: activeCycleGroup.color.textHex,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontWeight: 700,
              fontSize: "0.9rem",
            }}
          >
            <Clock size={16} />
            Siklus 3 Hari Aktif: {formatCycleRangeLabel(cycleState.cycleStartDate, cycleState.cycleEndDate)}
          </span>
          <span style={{ fontSize: "0.82rem", opacity: 0.9 }}>
            · Hari ini: <strong>{formatDateIdWithDay(cycleState.jakartaToday)}</strong>
            {" · "}
            Reset otomatis daftar petugas:{" "}
            <strong>
              {formatDateIdShort(cycleState.nextResetDate)} pukul 14:00 WIB
            </strong>
          </span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void handleResetCycleNow()}
          disabled={resettingCycle || loading}
          style={{
            backgroundColor: "rgba(255,255,255,0.85)",
            borderColor: activeCycleGroup.color.borderHex,
            color: activeCycleGroup.color.textHex,
          }}
        >
          <RefreshCw size={14} className={resettingCycle ? "animate-spin" : ""} />
          {resettingCycle ? "Mereset..." : "Reset Siklus Sekarang"}
        </Button>
      </div>

      {/* Navigation Tabs (khusus halaman Absensi Petugas) */}
      {mode === "absensi" && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            borderBottom: "1px solid var(--admin-border)",
            paddingBottom: "12px",
          }}
        >
          <Button
            variant={activeTab === "absensi" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("absensi")}
          >
            <CalendarCheck size={15} />
            Absensi Hari Ini
          </Button>
          <Button
            variant={activeTab === "petugas" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("petugas")}
          >
            <Users size={15} />
            Daftar Petugas ({officers.length})
          </Button>
        </div>
      )}

      {notice && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            backgroundColor: notice.type === "success" ? "#ecfdf5" : "#fef2f2",
            border: `1px solid ${notice.type === "success" ? "#a7f3d0" : "#fecaca"}`,
            color: notice.type === "success" ? "#065f46" : "#991b1b",
            fontSize: "0.9rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircle2 size={16} />
            {notice.message}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            style={{ fontWeight: 600, background: "transparent", border: 0, cursor: "pointer" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* TAB 1: ABSENSI HARI INI */}
      {activeTab === "absensi" && (
        <Card>
          <CardHeader>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
              <div>
                <CardTitle style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <CalendarCheck size={18} />
                  Absensi Harian Petugas (Siklus 3 Hari)
                </CardTitle>
                <CardDescription>
                  Absensi hanya dibuka untuk <strong>hari ini ({formatDateIdShort(cycleState.jakartaToday)})</strong>. Hari besok dan mendatang otomatis terkunci agar tidak bisa diisi sebelum waktunya.
                </CardDescription>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAllTodayStatus("hadir")}
                  disabled={loading || officers.length === 0}
                >
                  Semua Hadir Hari Ini
                </Button>
                <Button
                  onClick={() => void handleSaveTodayAttendance()}
                  disabled={saving || loading || officers.length === 0}
                >
                  <Save size={15} />
                  {saving ? "Menyimpan..." : `Simpan Absensi (${formatDateIdShort(cycleState.jakartaToday)})`}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p style={{ padding: "24px", textAlign: "center", color: "var(--admin-muted)" }}>
                Memuat data absensi...
              </p>
            ) : officers.length === 0 ? (
              <div style={{ padding: "32px", textAlign: "center", color: "var(--admin-muted)" }}>
                <p style={{ marginBottom: "12px" }}>
                  Belum ada petugas aktif untuk siklus ini. Tambahkan petugas di tab <strong>Daftar Petugas</strong>.
                </p>
                <Button size="sm" variant="outline" onClick={() => setActiveTab("petugas")}>
                  <UserPlus size={15} /> Tambah Petugas
                </Button>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead style={{ minWidth: "190px" }}>Nama Petugas</TableHead>
                      {absensiColumns.map((day) => {
                        const isToday = day === cycleState.jakartaToday;
                        const isFuture = day > cycleState.jakartaToday;
                        return (
                          <TableHead
                            key={day}
                            style={{
                              minWidth: "230px",
                              backgroundColor: isToday ? "#F0FDF4" : "#F8FAFC",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                              <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>
                                {formatDateIdWithDay(day)}
                              </span>
                              {isToday ? (
                                <Badge style={{ backgroundColor: "#16A34A", color: "#fff" }}>
                                  Hari Ini · Aktif
                                </Badge>
                              ) : isFuture ? (
                                <Badge variant="outline" style={{ color: "#64748B", gap: "4px" }}>
                                  <Lock size={11} /> Besok / Terkunci
                                </Badge>
                              ) : (
                                <Badge variant="outline" style={{ color: "#64748B", gap: "4px" }}>
                                  <Lock size={11} /> Selesai
                                </Badge>
                              )}
                            </div>
                          </TableHead>
                        );
                      })}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {officers.map((off) => (
                      <TableRow key={off.id}>
                        <TableCell>
                          <div style={{ fontWeight: 600 }}>{off.name}</div>
                          <div style={{ fontSize: "0.75rem", color: "var(--admin-muted)" }}>
                            {off.classUnit || "Petugas TEFA"}
                          </div>
                        </TableCell>
                        {absensiColumns.map((day) => {
                          const isToday = day === cycleState.jakartaToday;
                          const isFuture = day > cycleState.jakartaToday;
                          const key = `${off.name}_${day}`;
                          const savedMatch = attendance.find(
                            (a) => a.officerName === off.name && a.date === day
                          );
                          const val = attendanceDraft[key] || {
                            status: savedMatch ? savedMatch.status : "hadir",
                            notes: savedMatch ? savedMatch.notes : "",
                          };

                          if (isFuture) {
                            return (
                              <TableCell key={day} style={{ backgroundColor: "#FAFAFA" }}>
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    padding: "8px 10px",
                                    borderRadius: "6px",
                                    border: "1px dashed #CBD5E1",
                                    color: "#94A3B8",
                                    fontSize: "0.8rem",
                                  }}
                                >
                                  <Lock size={13} />
                                  <span>Belum waktunya absen</span>
                                </div>
                              </TableCell>
                            );
                          }

                          if (!isToday) {
                            const st = savedMatch ? statusBadgeStyle(savedMatch.status) : null;
                            return (
                              <TableCell key={day} style={{ backgroundColor: "#FAFAFA" }}>
                                {st && savedMatch ? (
                                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                    <span
                                      style={{
                                        display: "inline-block",
                                        width: "fit-content",
                                        padding: "2px 8px",
                                        borderRadius: "999px",
                                        fontSize: "0.75rem",
                                        fontWeight: 600,
                                        backgroundColor: st.backgroundColor,
                                        color: st.color,
                                        border: `1px solid ${st.borderColor}`,
                                      }}
                                    >
                                      {st.label}
                                    </span>
                                    {savedMatch.notes && (
                                      <span style={{ fontSize: "0.75rem", color: "var(--admin-muted)" }}>
                                        {savedMatch.notes}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span style={{ fontSize: "0.8rem", color: "#94A3B8" }}>
                                    Belum ada catatan
                                  </span>
                                )}
                              </TableCell>
                            );
                          }

                          return (
                            <TableCell key={day} style={{ backgroundColor: "#F0FDF4" }}>
                              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                <Select
                                  value={val.status}
                                  onValueChange={(newStatus) => {
                                    setAttendanceDraft((prev) => ({
                                      ...prev,
                                      [key]: {
                                        ...val,
                                        status: newStatus as AttendanceStatus,
                                      },
                                    }));
                                  }}
                                >
                                  <SelectTrigger className="h-8 text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="hadir">Hadir</SelectItem>
                                    <SelectItem value="izin">Izin</SelectItem>
                                    <SelectItem value="sakit">Sakit</SelectItem>
                                    <SelectItem value="alfa">Alfa</SelectItem>
                                  </SelectContent>
                                </Select>
                                <Input
                                  placeholder="Catatan hari ini (opsional)"
                                  value={val.notes}
                                  onChange={(e) => {
                                    setAttendanceDraft((prev) => ({
                                      ...prev,
                                      [key]: {
                                        ...val,
                                        notes: e.target.value,
                                      },
                                    }));
                                  }}
                                  className="h-7 text-xs"
                                />
                              </div>
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 2: REKAP & LAPORAN */}
      {activeTab === "laporan" && (
        <section className="admin-report-section" aria-label="Rekap absensi dan siklus petugas">
          <div className="report-toolbar" aria-label="Filter rekap petugas">
            <div className="report-granularity-wrap">
              <span className="report-control-label">Tampilkan per</span>
              <div className="report-granularity" role="group" aria-label="Granularitas rekap">
                <button
                  type="button"
                  aria-pressed={granularity === "cycle3"}
                  onClick={() => setGranularity("cycle3")}
                >
                  Siklus 3 Hari
                </button>
                <button
                  type="button"
                  aria-pressed={granularity === "day"}
                  onClick={() => setGranularity("day")}
                >
                  Harian
                </button>
                <button
                  type="button"
                  aria-pressed={granularity === "month"}
                  onClick={() => setGranularity("month")}
                >
                  Bulanan
                </button>
              </div>
            </div>

            <label className="report-select-control">
              <span className="report-control-label">Rentang</span>
              <select
                value={preset}
                onChange={(e) => setPreset(e.target.value as RecapPreset)}
                aria-label="Preset rentang tanggal"
              >
                <option value="all">Semua riwayat</option>
                <option value="activeCycle">Siklus aktif (3 hari)</option>
                <option value="last7">7 hari terakhir</option>
                <option value="last30">30 hari terakhir</option>
                <option value="thisMonth">Bulan ini</option>
                <option value="lastMonth">Bulan lalu</option>
                <option value="thisYear">Tahun ini</option>
                <option value="custom">Kustom</option>
              </select>
            </label>

            {preset === "custom" && (
              <div className="report-date-range">
                <label>
                  <span className="report-control-label">Dari</span>
                  <input
                    type="date"
                    value={filterFrom}
                    onChange={(e) => setFilterFrom(e.target.value)}
                    aria-label="Tanggal mulai"
                  />
                </label>
                <label>
                  <span className="report-control-label">Sampai</span>
                  <input
                    type="date"
                    value={filterTo}
                    onChange={(e) => setFilterTo(e.target.value)}
                    aria-label="Tanggal akhir"
                  />
                </label>
              </div>
            )}

            <label className="report-select-control">
              <span className="report-control-label">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter status kehadiran"
              >
                <option value="all">Semua</option>
                <option value="hadir">Hadir</option>
                <option value="izin">Izin</option>
                <option value="sakit">Sakit</option>
                <option value="alfa">Alfa</option>
              </select>
            </label>

            <div style={{ position: "relative", minWidth: "180px", flex: "1 1 180px", maxWidth: "250px" }}>
              <Search
                size={14}
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--admin-muted)",
                }}
              />
              <Input
                placeholder="Cari nama petugas..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="h-9 pl-8 text-sm"
              />
            </div>

            {hasNonDefaultFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="report-reset-button"
                onClick={resetRecapFilters}
              >
                <RotateCcw size={14} /> Reset
              </Button>
            )}

            <Dialog
              open={exportOpen}
              onOpenChange={(open) => {
                setExportOpen(open);
                if (!open) setExportError("");
              }}
            >
              <DialogTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="report-export-button"
                    disabled={loading || isCustomRangeInvalid}
                  />
                }
              >
                <Download size={15} /> Ekspor Excel
              </DialogTrigger>
              <DialogContent className="report-export-dialog">
                <DialogHeader>
                  <DialogTitle>Ekspor Rekap Petugas & Income (.xlsx)</DialogTitle>
                  <DialogDescription>
                    File Excel otomatis memberi warna pastel lembut berbeda pada setiap siklus 3 hari agar mudah dibaca guru pembimbing.
                  </DialogDescription>
                </DialogHeader>
                <dl className="report-export-summary">
                  <div>
                    <dt>Rentang</dt>
                    <dd>
                      {effectiveRange.from && effectiveRange.to
                        ? formatCycleRangeLabel(effectiveRange.from, effectiveRange.to)
                        : "Semua Riwayat"}
                    </dd>
                  </div>
                  <div>
                    <dt>Filter status</dt>
                    <dd>{statusFilter === "all" ? "Semua Status" : statusFilter.toUpperCase()}</dd>
                  </div>
                  <div>
                    <dt>Total catatan absensi</dt>
                    <dd>{filteredAttendance.length} baris</dd>
                  </div>
                  <div>
                    <dt>Laporan income tersimpan</dt>
                    <dd>{incomePeriods.length} periode</dd>
                  </div>
                </dl>
                <div className="report-export-options">
                  <label>
                    <Checkbox
                      checked={includeAttendanceDetail}
                      onCheckedChange={(checked) => setIncludeAttendanceDetail(checked === true)}
                    />
                    Sertakan sheet Absensi Harian (berwarna per siklus 3 hari)
                  </label>
                  <label>
                    <Checkbox
                      checked={includeIncomeSheet}
                      onCheckedChange={(checked) => setIncludeIncomeSheet(checked === true)}
                    />
                    Sertakan sheet Laporan Income Petugas
                  </label>
                </div>
                {exportError && (
                  <p className="report-inline-error" role="alert">
                    {exportError}
                  </p>
                )}
                <DialogFooter className="report-export-footer">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setExportOpen(false)}
                    disabled={exporting}
                  >
                    Batal
                  </Button>
                  <Button
                    type="button"
                    className="report-primary-button"
                    onClick={() => void handleExportExcel()}
                    disabled={exporting}
                  >
                    {exporting ? (
                      <>
                        <LoaderCircle size={15} className="report-spinner" />
                        Menyiapkan Excel...
                      </>
                    ) : (
                      <>
                        <FileSpreadsheet size={15} />
                        Unduh .xlsx
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {isCustomRangeInvalid && (
            <div className="report-inline-error" role="alert">
              Tanggal akhir harus sama dengan atau setelah tanggal awal.
            </div>
          )}

          {/* Summary KPI Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Hadir</CardDescription>
                <CardTitle style={{ fontSize: "1.6rem", color: "#15803d" }}>{recapSummary.hadir}</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ fontSize: "0.78rem", color: "var(--admin-muted)" }}>
                  Tingkat Kehadiran: <strong>{recapSummary.rate}%</strong>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Izin</CardDescription>
                <CardTitle style={{ fontSize: "1.6rem", color: "#0369a1" }}>{recapSummary.izin}</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ fontSize: "0.78rem", color: "var(--admin-muted)" }}>Keterangan izin</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Sakit</CardDescription>
                <CardTitle style={{ fontSize: "1.6rem", color: "#b45309" }}>{recapSummary.sakit}</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ fontSize: "0.78rem", color: "var(--admin-muted)" }}>Keterangan sakit</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Alfa</CardDescription>
                <CardTitle style={{ fontSize: "1.6rem", color: "#b91c1c" }}>{recapSummary.alfa}</CardTitle>
              </CardHeader>
              <CardContent>
                <div style={{ fontSize: "0.78rem", color: "var(--admin-muted)" }}>Tanpa keterangan</div>
              </CardContent>
            </Card>
          </div>

          {/* Accordion Period Table */}
          <section className="admin-panel report-period-panel">
            <header className="report-panel-heading">
              <div>
                <h3>Rekap per periode</h3>
                <p>Klik baris untuk memperluas rincian absensi petugas dan status income pada periode tersebut.</p>
              </div>
            </header>
            <div className="report-period-scroll">
              <table className="report-period-table">
                <thead>
                  <tr>
                    <th>Periode</th>
                    <th>Petugas</th>
                    <th>Hadir</th>
                    <th>Izin</th>
                    <th>Sakit</th>
                    <th>Alfa</th>
                    <th>Kehadiran</th>
                    <th>Income Periode</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: "center", padding: "24px", color: "var(--admin-muted)" }}>
                        Memuat rekap absensi...
                      </td>
                    </tr>
                  ) : recapRows.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <EmptyState
                          icon={<CalendarDays size={20} strokeWidth={1.75} />}
                          title="Belum ada data absensi pada filter ini"
                          description="Coba ubah rentang tanggal, status, atau kata kunci pencarian."
                        />
                      </td>
                    </tr>
                  ) : (
                    recapRows.map((row) => {
                      const isExpanded = expandedRowKey === row.key;
                      return (
                        <Fragment key={row.key}>
                          <tr className="report-period-row">
                            <th scope="row">
                              <button
                                type="button"
                                className="report-expand-button"
                                aria-expanded={isExpanded}
                                onClick={() =>
                                  setExpandedRowKey((curr) => (curr === row.key ? null : row.key))
                                }
                              >
                                {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                                {row.cycle && (
                                  <span
                                    title={row.cycle.color.name}
                                    style={{
                                      display: "inline-block",
                                      width: "10px",
                                      height: "10px",
                                      borderRadius: "999px",
                                      backgroundColor: row.cycle.color.bgHex,
                                      border: `1.5px solid ${row.cycle.color.borderHex}`,
                                      flexShrink: 0,
                                    }}
                                  />
                                )}
                                <span>{row.label}</span>
                              </button>
                            </th>
                            <td>{row.officerCount}</td>
                            <td style={{ color: "#15803d", fontWeight: 600 }}>{row.hadir}</td>
                            <td style={{ color: "#0369a1" }}>{row.izin}</td>
                            <td style={{ color: "#b45309" }}>{row.sakit}</td>
                            <td style={{ color: "#b91c1c" }}>{row.alfa}</td>
                            <td>{row.rate}%</td>
                            <td>
                              {row.incomePeriod ? (
                                <span style={{ fontWeight: 600, color: "#15803d" }}>
                                  {formatRupiah(row.incomePeriod.netBalance)}
                                </span>
                              ) : (
                                <span style={{ color: "var(--admin-muted)", fontSize: "0.82rem" }}>
                                  Belum dihitung
                                </span>
                              )}
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="report-period-details">
                              <td colSpan={8}>
                                <div className="report-expanded-content">
                                  <div
                                    style={{
                                      display: "flex",
                                      flexWrap: "wrap",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      gap: "8px",
                                      marginBottom: "10px",
                                    }}
                                  >
                                    <div style={{ fontSize: "0.85rem", color: "var(--admin-muted)" }}>
                                      Rincian absensi{" "}
                                      <strong>{formatCycleRangeLabel(row.periodStart, row.periodEnd)}</strong>
                                      {row.cycle ? ` · Warna Excel: ${row.cycle.color.name}` : ""}
                                    </div>
                                    {granularity === "cycle3" && (
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => jumpToIncomePeriod(row.periodStart, row.periodEnd)}
                                      >
                                        <Coins size={14} />
                                        {row.incomePeriod
                                          ? "Lihat / Edit Income Siklus Ini"
                                          : "Hitung Income Siklus Ini"}
                                      </Button>
                                    )}
                                  </div>

                                  {row.items.length > 0 ? (
                                    <div className="report-expanded-scroll">
                                      <table>
                                        <thead>
                                          <tr>
                                            <th>Tanggal</th>
                                            <th>Nama Petugas</th>
                                            <th>Status</th>
                                            <th>Catatan</th>
                                            <th>Dicatat Oleh</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {row.items.map((item) => {
                                            const st = statusBadgeStyle(item.status);
                                            return (
                                              <tr key={item.id}>
                                                <td>{formatDateIdWithDay(item.date)}</td>
                                                <td style={{ fontWeight: 600 }}>{item.officerName}</td>
                                                <td>
                                                  <span
                                                    style={{
                                                      display: "inline-block",
                                                      padding: "2px 8px",
                                                      borderRadius: "999px",
                                                      fontSize: "0.75rem",
                                                      fontWeight: 600,
                                                      backgroundColor: st.backgroundColor,
                                                      color: st.color,
                                                      border: `1px solid ${st.borderColor}`,
                                                    }}
                                                  >
                                                    {st.label}
                                                  </span>
                                                </td>
                                                <td>{item.notes || "—"}</td>
                                                <td>{item.recordedBy || "—"}</td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>
                                  ) : (
                                    <p className="report-muted">Tidak ada catatan absensi pada periode ini.</p>
                                  )}

                                  {row.incomePeriod && (
                                    <div
                                      style={{
                                        marginTop: "12px",
                                        padding: "10px 12px",
                                        borderRadius: "8px",
                                        backgroundColor: "#F8FAFC",
                                        border: "1px solid var(--admin-border)",
                                      }}
                                    >
                                      <div style={{ fontWeight: 600, fontSize: "0.85rem", marginBottom: "6px" }}>
                                        Ringkasan Income: Saldo {formatRupiah(row.incomePeriod.netBalance)} · Modal{" "}
                                        {formatRupiah(row.incomePeriod.totalCapital)} · Dibagikan{" "}
                                        {formatRupiah(row.incomePeriod.totalDistributed)}
                                      </div>
                                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                                        {row.incomePeriod.members.map((m) => (
                                          <Badge key={m.id} variant="secondary">
                                            {m.officerName} ({m.performancePercent}% · {m.daysPresent}/{m.totalDays} hr):{" "}
                                            <strong style={{ marginLeft: "4px" }}>
                                              {formatRupiah(m.totalIncome)}
                                            </strong>
                                          </Badge>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </section>
      )}

      {/* TAB 3: INCOME PETUGAS */}
      {activeTab === "income" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <Card>
            <CardHeader>
              <CardTitle style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Coins size={18} />
                Kalkulator Pembagian Income Petugas TEFA
              </CardTitle>
              <CardDescription>
                Ketua kelompok atau admin memasukkan hasil akhir keuangan, persentase kinerja tiap petugas (0–100%), serta modal (jika ada). Sistem otomatis menggabungkan faktor kehadiran dari absensi agar pembagian adil dan transparan.
              </CardDescription>
            </CardHeader>
            <CardContent style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "12px",
                  alignItems: "end",
                }}
              >
                <div>
                  <Label>Pilih Siklus 3 Hari</Label>
                  <select
                    value={
                      threeDayCycles.some(
                        (c) => c.cycleStart === incomeStart && c.cycleEnd === incomeEnd
                      )
                        ? `${incomeStart}_${incomeEnd}`
                        : "custom"
                    }
                    onChange={(e) => {
                      if (e.target.value === "custom") return;
                      const [s, end] = e.target.value.split("_");
                      setIncomeStart(s);
                      setIncomeEnd(end);
                    }}
                    style={{
                      width: "100%",
                      height: "36px",
                      borderRadius: "6px",
                      border: "1px solid var(--admin-border)",
                      padding: "0 10px",
                      fontSize: "0.875rem",
                      backgroundColor: "var(--background)",
                      marginTop: "6px",
                    }}
                  >
                    {threeDayCycles.map((c) => (
                      <option key={c.cycleStart} value={`${c.cycleStart}_${c.cycleEnd}`}>
                        Siklus #{c.cycleIndex + 1} · {c.label}
                      </option>
                    ))}
                    <option value="custom">Rentang Kustom</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="income-start">Dari Tanggal</Label>
                  <Input
                    id="income-start"
                    type="date"
                    value={incomeStart}
                    onChange={(e) => setIncomeStart(e.target.value)}
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="income-end">Sampai Tanggal</Label>
                  <Input
                    id="income-end"
                    type="date"
                    value={incomeEnd}
                    onChange={(e) => setIncomeEnd(e.target.value)}
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="income-net-balance">Hasil Akhir Keuangan (Rp)</Label>
                  <Input
                    id="income-net-balance"
                    type="text"
                    inputMode="numeric"
                    value={incomeNetInput}
                    onChange={(e) => setIncomeNetInput(e.target.value.replace(/[^\d]/g, ""))}
                    onKeyDown={(e) => handleIncomeEnterKey(e, "perf-input-0")}
                    placeholder="Contoh: 200000"
                    className="mt-1.5 font-semibold"
                  />
                </div>

                <div>
                  <Label htmlFor="income-notes">Catatan Periode (Opsional)</Label>
                  <Input
                    id="income-notes"
                    type="text"
                    value={incomeNotes}
                    onChange={(e) => setIncomeNotes(e.target.value)}
                    placeholder="Contoh: Shift Pagi/Siang TEFA"
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  backgroundColor: "#F8FAFC",
                  border: "1px solid var(--admin-border)",
                  fontSize: "0.82rem",
                }}
              >
                <div>
                  <strong>Rumus Pembagian ({incomeTotalDays} hari):</strong>{" "}
                  <code>Modal + ((Kinerja% × (Hadir / {incomeTotalDays})) ÷ Total Bobot) × Sisa Laba</code>
                  <span style={{ color: "var(--admin-muted)", marginLeft: "6px" }}>
                    (Tekan Enter di kolom kinerja/modal untuk pindah cepat)
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    populateIncomePeriod(incomeStart, incomeEnd, attendance, officers, incomePeriods)
                  }
                >
                  <RefreshCw size={13} /> Muat Ulang dari Absensi
                </Button>
              </div>

              {incomeCalc.isDeficit && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    backgroundColor: "#FEF2F2",
                    border: "1px solid #FECACA",
                    color: "#991B1B",
                    fontSize: "0.85rem",
                  }}
                >
                  <strong>Perhatian:</strong> Total modal petugas ({formatRupiah(incomeCalc.totalCapital)}) lebih besar dari hasil akhir keuangan ({formatRupiah(incomeCalc.netBalance)}). Sisa saldo dikembalikan secara proporsional terhadap modal.
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px" }}>
                <div style={{ padding: "12px", borderRadius: "8px", border: "1px solid var(--admin-border)" }}>
                  <div style={{ fontSize: "0.76rem", color: "var(--admin-muted)" }}>Hasil Akhir Keuangan</div>
                  <div style={{ fontSize: "1.15rem", fontWeight: 700 }}>{formatRupiah(incomeCalc.netBalance)}</div>
                </div>
                <div style={{ padding: "12px", borderRadius: "8px", border: "1px solid var(--admin-border)" }}>
                  <div style={{ fontSize: "0.76rem", color: "var(--admin-muted)" }}>Total Modal Kembali</div>
                  <div style={{ fontSize: "1.15rem", fontWeight: 700 }}>{formatRupiah(incomeCalc.totalCapital)}</div>
                </div>
                <div style={{ padding: "12px", borderRadius: "8px", border: "1px solid var(--admin-border)" }}>
                  <div style={{ fontSize: "0.76rem", color: "var(--admin-muted)" }}>Sisa Laba Dibagikan</div>
                  <div
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: 700,
                      color: incomeCalc.remainingProfit >= 0 ? "#0369a1" : "#b91c1c",
                    }}
                  >
                    {formatRupiah(Math.max(0, incomeCalc.remainingProfit))}
                  </div>
                </div>
                <div style={{ padding: "12px", borderRadius: "8px", border: "1px solid var(--admin-border)", backgroundColor: "#F0FDF4" }}>
                  <div style={{ fontSize: "0.76rem", color: "#166534" }}>Total Tersalurkan</div>
                  <div style={{ fontSize: "1.15rem", fontWeight: 700, color: "#15803d" }}>
                    {formatRupiah(incomeCalc.totalDistributed)}
                  </div>
                </div>
              </div>

              {incomeCalc.members.length === 0 ? (
                <EmptyState
                  icon={<Wallet size={20} />}
                  title="Belum ada petugas pada periode ini"
                  description="Tambahkan petugas melalui tombol di bawah atau pilih siklus yang sudah memiliki catatan absensi."
                />
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead style={{ minWidth: "160px" }}>Nama Petugas</TableHead>
                        <TableHead style={{ width: "110px" }}>Hadir (/{incomeTotalDays} hr)</TableHead>
                        <TableHead style={{ width: "95px" }}>Faktor</TableHead>
                        <TableHead style={{ width: "120px" }}>Kinerja (%)</TableHead>
                        <TableHead style={{ width: "145px" }}>Modal (Rp)</TableHead>
                        <TableHead style={{ textAlign: "right" }}>Bagi Hasil</TableHead>
                        <TableHead style={{ textAlign: "right" }}>Total Diterima</TableHead>
                        <TableHead style={{ width: "50px" }} />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {incomeCalc.members.map((m, idx) => (
                        <TableRow key={m.officerName}>
                          <TableCell style={{ fontWeight: 600 }}>{m.officerName}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              max={incomeTotalDays}
                              value={incomeRows[idx]?.daysPresent ?? 0}
                              onChange={(e) => {
                                const val = Math.max(0, Math.min(incomeTotalDays, Number(e.target.value) || 0));
                                setIncomeRows((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, daysPresent: val } : item))
                                );
                              }}
                              className="h-8 text-xs"
                            />
                          </TableCell>
                          <TableCell style={{ fontSize: "0.82rem", color: "var(--admin-muted)" }}>
                            {m.attendanceFactor.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Input
                              id={`perf-input-${idx}`}
                              type="number"
                              min={0}
                              max={100}
                              step="1"
                              value={incomeRows[idx]?.performancePercent ?? 0}
                              onChange={(e) => {
                                const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                                setIncomeRows((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, performancePercent: val } : item
                                  )
                                );
                              }}
                              onKeyDown={(e) =>
                                handleIncomeEnterKey(
                                  e,
                                  idx + 1 < incomeCalc.members.length
                                    ? `perf-input-${idx + 1}`
                                    : `cap-input-0`
                                )
                              }
                              className="h-8 text-xs font-semibold"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              id={`cap-input-${idx}`}
                              type="text"
                              inputMode="numeric"
                              value={String(incomeRows[idx]?.capitalAmount ?? 0)}
                              onChange={(e) => {
                                const val = Number(e.target.value.replace(/[^\d]/g, "")) || 0;
                                setIncomeRows((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, capitalAmount: val } : item))
                                );
                              }}
                              onKeyDown={(e) =>
                                handleIncomeEnterKey(
                                  e,
                                  idx + 1 < incomeCalc.members.length
                                    ? `cap-input-${idx + 1}`
                                    : "save-income-btn"
                                )
                              }
                              className="h-8 text-xs"
                            />
                          </TableCell>
                          <TableCell style={{ textAlign: "right", color: "#0369a1", fontWeight: 500 }}>
                            {formatRupiah(m.profitShare)}
                          </TableCell>
                          <TableCell style={{ textAlign: "right", color: "#15803d", fontWeight: 700 }}>
                            {formatRupiah(m.totalIncome)}
                          </TableCell>
                          <TableCell>
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              onClick={() =>
                                setIncomeRows((prev) => prev.filter((_, i) => i !== idx))
                              }
                              title="Hapus baris dari perhitungan ini"
                              style={{ color: "#dc2626" }}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  paddingTop: "6px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Input
                    placeholder="Tambah petugas manual ke hitungan..."
                    value={manualOfficerName}
                    onChange={(e) => setManualOfficerName(e.target.value)}
                    className="h-9 text-sm"
                    style={{ width: "240px" }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const clean = manualOfficerName.trim();
                      if (!clean) return;
                      if (incomeRows.some((r) => r.officerName.toLowerCase() === clean.toLowerCase())) {
                        setNotice({ type: "error", message: `Petugas "${clean}" sudah ada di daftar perhitungan.` });
                        return;
                      }
                      const hadirCount = attendance.filter(
                        (a) =>
                          a.officerName.toLowerCase() === clean.toLowerCase() &&
                          a.date >= incomeStart &&
                          a.date <= incomeEnd &&
                          a.status === "hadir"
                      ).length;
                      setIncomeRows((prev) => [
                        ...prev,
                        {
                          officerName: clean,
                          daysPresent: hadirCount,
                          performancePercent: 100,
                          capitalAmount: 0,
                        },
                      ]);
                      setManualOfficerName("");
                    }}
                  >
                    <Plus size={14} /> Tambah
                  </Button>
                </div>

                <Button
                  id="save-income-btn"
                  type="button"
                  onClick={() => void handleSaveIncome()}
                  disabled={savingIncome || incomeCalc.members.length === 0}
                >
                  <Save size={15} />
                  {savingIncome ? "Menyimpan..." : "Simpan Perhitungan Income"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle style={{ fontSize: "1.05rem" }}>Riwayat Pembagian Income Petugas</CardTitle>
              <CardDescription>
                Klik baris periode untuk melihat rincian pembagian per petugas, memuat ke kalkulator, atau ekspor ke Excel dari halaman Rekap & Laporan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {incomePeriods.length === 0 ? (
                <p style={{ textAlign: "center", padding: "20px", color: "var(--admin-muted)", fontSize: "0.9rem" }}>
                  Belum ada riwayat pembagian income yang disimpan.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {incomePeriods.map((period) => {
                    const isOpen = expandedIncomeId === period.id;
                    const cycle = threeDayCycles.find(
                      (c) => c.cycleStart === period.periodStart && c.cycleEnd === period.periodEnd
                    );
                    const pastel = cycle ? cycle.color : getCyclePastelColor(0);
                    const label = formatCycleRangeLabel(period.periodStart, period.periodEnd);

                    return (
                      <div
                        key={period.id}
                        style={{
                          border: "1px solid var(--admin-border)",
                          borderRadius: "10px",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "10px",
                            padding: "12px 14px",
                            backgroundColor: pastel.bgHex,
                            color: pastel.textHex,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedIncomeId((curr) => (curr === period.id ? null : period.id))}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              background: "transparent",
                              border: 0,
                              cursor: "pointer",
                              color: "inherit",
                              fontWeight: 700,
                              fontSize: "0.92rem",
                              padding: 0,
                            }}
                          >
                            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            <span>{cycle ? `Siklus #${cycle.cycleIndex + 1} · ${label}` : label}</span>
                            <span style={{ fontWeight: 500, fontSize: "0.82rem", opacity: 0.9 }}>
                              ({period.members.length} petugas)
                            </span>
                          </button>
                          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
                            <span style={{ fontSize: "0.85rem", fontWeight: 700 }}>
                              Saldo: {formatRupiah(period.netBalance)}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              style={{ backgroundColor: "rgba(255,255,255,0.85)" }}
                              onClick={() => jumpToIncomePeriod(period.periodStart, period.periodEnd)}
                            >
                              Muat ke Kalkulator
                            </Button>
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              style={{ color: "#991b1b", backgroundColor: "rgba(255,255,255,0.75)" }}
                              onClick={() => void handleDeleteIncomePeriod(period.id, label)}
                              title="Hapus periode income"
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>

                        {isOpen && (
                          <div style={{ padding: "12px 14px", backgroundColor: "#fff" }}>
                            <div style={{ fontSize: "0.82rem", color: "var(--admin-muted)", marginBottom: "8px" }}>
                              Catatan: <strong>{period.notes || "—"}</strong> · Dicatat oleh:{" "}
                              <strong>{period.recordedBy || "—"}</strong> · Total Modal:{" "}
                              <strong>{formatRupiah(period.totalCapital)}</strong> · Total Tersalurkan:{" "}
                              <strong>{formatRupiah(period.totalDistributed)}</strong>
                            </div>
                            <div style={{ overflowX: "auto" }}>
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Nama Petugas</TableHead>
                                    <TableHead>Hadir</TableHead>
                                    <TableHead>Kinerja</TableHead>
                                    <TableHead style={{ textAlign: "right" }}>Modal</TableHead>
                                    <TableHead style={{ textAlign: "right" }}>Bagi Hasil</TableHead>
                                    <TableHead style={{ textAlign: "right" }}>Total Diterima</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {period.members.map((m) => (
                                    <TableRow key={m.id}>
                                      <TableCell style={{ fontWeight: 600 }}>{m.officerName}</TableCell>
                                      <TableCell>
                                        {m.daysPresent}/{m.totalDays} hari
                                      </TableCell>
                                      <TableCell>{m.performancePercent}%</TableCell>
                                      <TableCell style={{ textAlign: "right" }}>{formatRupiah(m.capitalAmount)}</TableCell>
                                      <TableCell style={{ textAlign: "right", color: "#0369a1" }}>
                                        {formatRupiah(m.profitShare)}
                                      </TableCell>
                                      <TableCell style={{ textAlign: "right", fontWeight: 700, color: "#15803d" }}>
                                        {formatRupiah(m.totalIncome)}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: DAFTAR PETUGAS */}
      {activeTab === "petugas" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.25rem" }}>
          <Card>
            <CardHeader>
              <CardTitle style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "1.05rem" }}>
                <UserPlus size={18} />
                Tambah Petugas TEFA
              </CardTitle>
              <CardDescription>
                Daftarkan siswa/petugas yang bertugas untuk siklus 3 hari aktif ini. Daftar ini otomatis ter-reset setiap 3 hari pukul 14:00 WIB.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddOfficer} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <Label htmlFor="officer-name">Nama Lengkap Siswa *</Label>
                  <Input
                    id="officer-name"
                    placeholder="Contoh: Ahmad Maulana"
                    value={newOfficerName}
                    onChange={(e) => setNewOfficerName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="officer-class">Kelas / Unit TEFA</Label>
                  <Input
                    id="officer-class"
                    placeholder="Contoh: XI RPL 1"
                    value={newOfficerClass}
                    onChange={(e) => setNewOfficerClass(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="officer-phone">No. WhatsApp (Opsional)</Label>
                  <Input
                    id="officer-phone"
                    placeholder="Contoh: 081234567890"
                    value={newOfficerPhone}
                    onChange={(e) => setNewOfficerPhone(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={addingOfficer}>
                  <UserPlus size={15} />
                  {addingOfficer ? "Menambahkan..." : "Tambahkan ke Daftar Petugas"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "1.05rem" }}>
                <Users size={18} />
                Daftar Petugas Aktif ({officers.length})
              </CardTitle>
              <CardDescription>
                Berlaku untuk siklus {formatCycleRangeLabel(cycleState.cycleStartDate, cycleState.cycleEndDate)}. Riwayat absensi & income tetap aman setelah reset.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {officers.length === 0 ? (
                <p style={{ textAlign: "center", padding: "24px", color: "var(--admin-muted)", fontSize: "0.9rem" }}>
                  Belum ada petugas terdaftar di siklus ini.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama Petugas</TableHead>
                      <TableHead>Kelas / Unit</TableHead>
                      <TableHead>No. WA</TableHead>
                      <TableHead style={{ width: "60px", textAlign: "right" }}>Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {officers.map((off) => (
                      <TableRow key={off.id}>
                        <TableCell style={{ fontWeight: 600 }}>{off.name}</TableCell>
                        <TableCell>{off.classUnit || "-"}</TableCell>
                        <TableCell>{off.phone || "-"}</TableCell>
                        <TableCell style={{ textAlign: "right" }}>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleDeleteOfficer(off.id, off.name)}
                            style={{ color: "#dc2626" }}
                            title="Hapus Petugas"
                          >
                            <Trash2 size={14} />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
