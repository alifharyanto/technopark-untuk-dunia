export interface CyclePastelColor {
  name: string;
  bgHex: string;
  borderHex: string;
  textHex: string;
  excelArgb: string;
  excelAccentArgb: string;
}

export const CYCLE_PASTEL_COLORS: CyclePastelColor[] = [
  {
    name: "Merah Muda Soft",
    bgHex: "#FDE8E8",
    borderHex: "#F8B4B4",
    textHex: "#9B1C1C",
    excelArgb: "FFFDE8E8",
    excelAccentArgb: "FFF8B4B4",
  },
  {
    name: "Biru Langit Soft",
    bgHex: "#E0F2FE",
    borderHex: "#BAE6FD",
    textHex: "#075985",
    excelArgb: "FFE0F2FE",
    excelAccentArgb: "FFBAE6FD",
  },
  {
    name: "Hijau Mint Soft",
    bgHex: "#DCFCE7",
    borderHex: "#BBF7D0",
    textHex: "#166534",
    excelArgb: "FFDCFCE7",
    excelAccentArgb: "FFBBF7D0",
  },
  {
    name: "Lavender Soft",
    bgHex: "#EDE9FE",
    borderHex: "#DDD6FE",
    textHex: "#5B21B6",
    excelArgb: "FFEDE9FE",
    excelAccentArgb: "FFDDD6FE",
  },
  {
    name: "Kuning Mentega Soft",
    bgHex: "#FEF9C3",
    borderHex: "#FEF08A",
    textHex: "#854D0E",
    excelArgb: "FFFEF9C3",
    excelAccentArgb: "FFFEF08A",
  },
  {
    name: "Persik Soft",
    bgHex: "#FFEDD5",
    borderHex: "#FED7AA",
    textHex: "#9A3412",
    excelArgb: "FFFFEDD5",
    excelAccentArgb: "FFFED7AA",
  },
  {
    name: "Toska Soft",
    bgHex: "#CCFBF1",
    borderHex: "#99F6E4",
    textHex: "#115E59",
    excelArgb: "FFCCFBF1",
    excelAccentArgb: "FF99F6E4",
  },
];

export function getCyclePastelColor(cycleIndex: number): CyclePastelColor {
  const safeIdx = Math.abs(Math.trunc(cycleIndex)) % CYCLE_PASTEL_COLORS.length;
  return CYCLE_PASTEL_COLORS[safeIdx];
}

export function getJakartaNowParts(date: Date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const p: Record<string, string> = {};
  for (const part of parts) {
    p[part.type] = part.value;
  }
  const hourNum = parseInt(p.hour || "0", 10);
  return {
    year: p.year,
    month: p.month,
    day: p.day,
    hour: hourNum === 24 ? 0 : hourNum,
    minute: parseInt(p.minute || "0", 10),
    second: parseInt(p.second || "0", 10),
    dateStr: `${p.year}-${p.month}-${p.day}`,
  };
}

export function isValidYmd(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

export function addDaysYmd(dateStr: string, deltaDays: number): string {
  if (!isValidYmd(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d + deltaDays);
  return new Date(utc).toISOString().slice(0, 10);
}

export function diffDaysYmd(fromDate: string, toDate: string): number {
  if (!isValidYmd(fromDate) || !isValidYmd(toDate)) return 0;
  const [fy, fm, fd] = fromDate.split("-").map(Number);
  const [ty, tm, td] = toDate.split("-").map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function getThreeDayWindow(cycleStartDate: string): [string, string, string] {
  return [
    cycleStartDate,
    addDaysYmd(cycleStartDate, 1),
    addDaysYmd(cycleStartDate, 2),
  ];
}

export function formatDateIdShort(dateStr: string): string {
  if (!isValidYmd(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return utc.toLocaleDateString("id-ID", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateIdWithDay(dateStr: string): string {
  if (!isValidYmd(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return utc.toLocaleDateString("id-ID", {
    timeZone: "UTC",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatCycleRangeLabel(startDate: string, endDate: string): string {
  if (!isValidYmd(startDate) || !isValidYmd(endDate)) return `${startDate} - ${endDate}`;
  if (startDate === endDate) return formatDateIdShort(startDate);
  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);
  const sUtc = new Date(Date.UTC(sy, sm - 1, sd));
  const eUtc = new Date(Date.UTC(ey, em - 1, ed));
  if (sy === ey && sm === em) {
    const startDay = String(sd).padStart(2, "0");
    return `${startDay} – ${eUtc.toLocaleDateString("id-ID", {
      timeZone: "UTC",
      day: "2-digit",
      month: "short",
      year: "numeric",
    })}`;
  }
  return `${sUtc.toLocaleDateString("id-ID", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  })} – ${eUtc.toLocaleDateString("id-ID", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  })}`;
}

export interface ThreeDayCycleGroup {
  cycleIndex: number;
  cycleStart: string;
  cycleEnd: string;
  label: string;
  dates: string[];
  color: CyclePastelColor;
}

/**
 * Mengelompokkan seluruh tanggal absensi (dan periode income / siklus aktif)
 * ke dalam blok siklus 3 hari secara kronologis, masing-masing diberi warna pastel soft.
 */
export function buildThreeDayCycles(
  attendanceDates: string[],
  activeCycleStart?: string,
  knownPeriods: Array<{ periodStart: string; periodEnd: string }> = []
): ThreeDayCycleGroup[] {
  const uniqueSet = new Set<string>();
  for (const d of attendanceDates) {
    if (isValidYmd(d)) uniqueSet.add(d);
  }
  if (activeCycleStart && isValidYmd(activeCycleStart)) {
    uniqueSet.add(activeCycleStart);
  }
  for (const p of knownPeriods) {
    if (isValidYmd(p.periodStart)) uniqueSet.add(p.periodStart);
  }

  const sortedDates = Array.from(uniqueSet).sort();
  if (sortedDates.length === 0) return [];

  const sortedKnown = [...knownPeriods]
    .filter((p) => isValidYmd(p.periodStart) && isValidYmd(p.periodEnd))
    .sort((a, b) => a.periodStart.localeCompare(b.periodStart));

  const cycles: ThreeDayCycleGroup[] = [];
  let cursorStart = "";
  let cursorEnd = "";

  const pushCycle = (start: string, end: string) => {
    const idx = cycles.length;
    cycles.push({
      cycleIndex: idx,
      cycleStart: start,
      cycleEnd: end,
      label: formatCycleRangeLabel(start, end),
      dates: [],
      color: getCyclePastelColor(idx),
    });
  };

  for (const date of sortedDates) {
    // Check if date falls inside an explicit known income period
    const matchedKnown = sortedKnown.find(
      (p) => date >= p.periodStart && date <= p.periodEnd
    );

    if (matchedKnown) {
      if (matchedKnown.periodStart !== cursorStart || matchedKnown.periodEnd !== cursorEnd) {
        cursorStart = matchedKnown.periodStart;
        cursorEnd = matchedKnown.periodEnd;
        pushCycle(cursorStart, cursorEnd);
      }
      cycles[cycles.length - 1].dates.push(date);
      continue;
    }

    // Align with activeCycleStart if date >= activeCycleStart
    if (activeCycleStart && isValidYmd(activeCycleStart) && date >= activeCycleStart) {
      const offset = diffDaysYmd(activeCycleStart, date);
      const bucket = Math.floor(offset / 3);
      const start = addDaysYmd(activeCycleStart, bucket * 3);
      const end = addDaysYmd(start, 2);
      if (start !== cursorStart || end !== cursorEnd) {
        cursorStart = start;
        cursorEnd = end;
        pushCycle(cursorStart, cursorEnd);
      }
      cycles[cycles.length - 1].dates.push(date);
      continue;
    }

    if (!cursorStart || date > cursorEnd) {
      cursorStart = date;
      // If there's a known period or activeCycleStart right after within 2 days, stop before it
      let tentativeEnd = addDaysYmd(date, 2);
      if (activeCycleStart && isValidYmd(activeCycleStart) && activeCycleStart > date && activeCycleStart <= tentativeEnd) {
        tentativeEnd = addDaysYmd(activeCycleStart, -1);
      }
      for (const kp of sortedKnown) {
        if (kp.periodStart > date && kp.periodStart <= tentativeEnd) {
          tentativeEnd = addDaysYmd(kp.periodStart, -1);
        }
      }
      cursorEnd = tentativeEnd < cursorStart ? cursorStart : tentativeEnd;
      pushCycle(cursorStart, cursorEnd);
    }

    cycles[cycles.length - 1].dates.push(date);
  }

  return cycles;
}

export function findCycleForDate(
  date: string,
  cycles: ThreeDayCycleGroup[]
): ThreeDayCycleGroup | null {
  for (const c of cycles) {
    if (date >= c.cycleStart && date <= c.cycleEnd) return c;
  }
  return null;
}

export interface IncomeMemberInput {
  officerName: string;
  daysPresent: number;
  performancePercent: number;
  capitalAmount: number;
}

export interface IncomeMemberCalculated extends IncomeMemberInput {
  totalDays: number;
  attendanceFactor: number;
  weightedScore: number;
  profitShare: number;
  totalIncome: number;
}

export interface IncomeCalculationResult {
  netBalance: number;
  totalDays: number;
  totalCapital: number;
  remainingProfit: number;
  totalWeightedScore: number;
  totalDistributed: number;
  isDeficit: boolean;
  members: IncomeMemberCalculated[];
}

export function calculateIncomeDistribution(
  netBalanceInput: number,
  totalDaysInput: number,
  membersInput: IncomeMemberInput[]
): IncomeCalculationResult {
  const netBalance = Math.max(0, Math.round(Number.isFinite(netBalanceInput) ? netBalanceInput : 0));
  const totalDays = Math.max(1, Math.min(31, Math.round(Number.isFinite(totalDaysInput) ? totalDaysInput : 3)));

  const normalized = membersInput.map((m) => {
    const daysPresent = Math.max(0, Math.min(totalDays, Math.round(Number.isFinite(m.daysPresent) ? m.daysPresent : 0)));
    const performancePercent = Math.max(0, Math.min(100, Number.isFinite(m.performancePercent) ? Number(m.performancePercent) : 0));
    const capitalAmount = Math.max(0, Math.round(Number.isFinite(m.capitalAmount) ? m.capitalAmount : 0));
    const attendanceFactor = daysPresent / totalDays;
    const weightedScore = performancePercent * attendanceFactor;
    return {
      officerName: m.officerName.trim(),
      daysPresent,
      totalDays,
      performancePercent: Math.round(performancePercent * 100) / 100,
      capitalAmount,
      attendanceFactor: Math.round(attendanceFactor * 10000) / 10000,
      weightedScore: Math.round(weightedScore * 10000) / 10000,
    };
  });

  const totalCapital = normalized.reduce((sum, m) => sum + m.capitalAmount, 0);
  const remainingProfit = netBalance - totalCapital;
  const totalWeightedScore = normalized.reduce((sum, m) => sum + m.weightedScore, 0);
  const isDeficit = remainingProfit < 0;

  if (normalized.length === 0) {
    return {
      netBalance,
      totalDays,
      totalCapital: 0,
      remainingProfit: netBalance,
      totalWeightedScore: 0,
      totalDistributed: 0,
      isDeficit: false,
      members: [],
    };
  }

  let members: IncomeMemberCalculated[] = [];

  if (isDeficit) {
    // Jika total modal melebihi hasil akhir, kembalikan modal secara proporsional agar tidak melebihi netBalance
    if (totalCapital > 0 && netBalance > 0) {
      const exactCaps = normalized.map((m) => (m.capitalAmount / totalCapital) * netBalance);
      const floored = exactCaps.map((val) => Math.floor(val));
      let remainder = netBalance - floored.reduce((a, b) => a + b, 0);
      const indices = exactCaps
        .map((val, idx) => ({ idx, frac: val - floored[idx] }))
        .sort((a, b) => b.frac - a.frac);
      for (let i = 0; i < indices.length && remainder > 0; i++) {
        floored[indices[i].idx] += 1;
        remainder--;
      }
      members = normalized.map((m, idx) => ({
        ...m,
        profitShare: 0,
        totalIncome: floored[idx],
      }));
    } else {
      members = normalized.map((m) => ({
        ...m,
        profitShare: 0,
        totalIncome: 0,
      }));
    }
  } else if (remainingProfit === 0 || totalWeightedScore <= 0) {
    members = normalized.map((m) => ({
      ...m,
      profitShare: 0,
      totalIncome: m.capitalAmount,
    }));
  } else {
    // Metode sisa terbesar (Hamilton) agar jumlah bagi hasil tepat sama dengan remainingProfit
    const exactShares = normalized.map((m) => (m.weightedScore / totalWeightedScore) * remainingProfit);
    const floored = exactShares.map((val) => Math.floor(val));
    let remainder = remainingProfit - floored.reduce((a, b) => a + b, 0);
    const order = exactShares
      .map((val, idx) => ({ idx, frac: val - floored[idx], score: normalized[idx].weightedScore }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.frac - a.frac);

    for (let i = 0; i < order.length && remainder > 0; i++) {
      floored[order[i].idx] += 1;
      remainder--;
    }

    members = normalized.map((m, idx) => ({
      ...m,
      profitShare: floored[idx],
      totalIncome: m.capitalAmount + floored[idx],
    }));
  }

  const totalDistributed = members.reduce((sum, m) => sum + m.totalIncome, 0);

  return {
    netBalance,
    totalDays,
    totalCapital,
    remainingProfit,
    totalWeightedScore: Math.round(totalWeightedScore * 10000) / 10000,
    totalDistributed,
    isDeficit,
    members,
  };
}
