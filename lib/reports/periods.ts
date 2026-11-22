export type ReportGranularity = "day" | "week" | "month" | "year";

const DAY_MS = 24 * 60 * 60 * 1000;
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

export function parseCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  if (Number(match[1]) < 1000) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toISOString().slice(0, 10) === value ? date : null;
}

export function formatCalendarDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

export function addCalendarDays(value: string, days: number) {
  const date = parseCalendarDate(value);
  if (!date) throw new RangeError(`Tanggal tidak valid: ${value}`);
  date.setUTCDate(date.getUTCDate() + days);
  return formatCalendarDate(date);
}

export function getCalendarDayCount(from: string, to: string) {
  const start = parseCalendarDate(from);
  const end = parseCalendarDate(to);
  if (!start || !end || start > end) throw new RangeError("Rentang tanggal tidak valid.");
  return Math.floor((end.getTime() - start.getTime()) / DAY_MS) + 1;
}

export function jakartaDateBoundaryToUtc(value: string, exclusiveEnd = false) {
  const date = parseCalendarDate(value);
  if (!date) throw new RangeError(`Tanggal tidak valid: ${value}`);
  if (exclusiveEnd) date.setUTCDate(date.getUTCDate() + 1);
  return new Date(date.getTime() - JAKARTA_OFFSET_MS).toISOString().slice(0, 23).replace("T", " ");
}

export function utcDateTimeToJakartaDate(value: string) {
  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const date = new Date(`${normalized.replace(/Z$/, "")}Z`);
  if (Number.isNaN(date.getTime())) throw new RangeError(`Waktu UTC tidak valid: ${value}`);
  return formatCalendarDate(new Date(date.getTime() + JAKARTA_OFFSET_MS));
}

export function getPeriodStarts(from: string, to: string, granularity: ReportGranularity) {
  const start = parseCalendarDate(from);
  const end = parseCalendarDate(to);
  if (!start || !end || start > end) throw new RangeError("Rentang tanggal tidak valid.");

  if (granularity === "week") {
    const weekdayFromMonday = (start.getUTCDay() + 6) % 7;
    start.setUTCDate(start.getUTCDate() - weekdayFromMonday);
  } else if (granularity === "month") {
    start.setUTCDate(1);
  } else if (granularity === "year") {
    start.setUTCMonth(0, 1);
  }

  const starts: string[] = [];
  while (start <= end) {
    starts.push(formatCalendarDate(start));
    if (granularity === "day") start.setUTCDate(start.getUTCDate() + 1);
    if (granularity === "week") start.setUTCDate(start.getUTCDate() + 7);
    if (granularity === "month") start.setUTCMonth(start.getUTCMonth() + 1);
    if (granularity === "year") start.setUTCFullYear(start.getUTCFullYear() + 1);
  }
  return starts;
}

export function getPeriodEnd(start: string, granularity: ReportGranularity) {
  if (granularity === "week") return addCalendarDays(start, 6);
  if (granularity === "month") {
    const date = parseCalendarDate(start);
    if (!date) throw new RangeError(`Tanggal tidak valid: ${start}`);
    date.setUTCMonth(date.getUTCMonth() + 1, 0);
    return formatCalendarDate(date);
  }
  if (granularity === "year") {
    const date = parseCalendarDate(start);
    if (!date) throw new RangeError(`Tanggal tidak valid: ${start}`);
    return `${date.getUTCFullYear()}-12-31`;
  }
  return start;
}

export function getIsoWeekNumber(value: string) {
  const date = parseCalendarDate(value);
  if (!date) throw new RangeError(`Tanggal tidak valid: ${value}`);
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.ceil(((date.getTime() - yearStart) / DAY_MS + 1) / 7);
}

export function formatPeriodLabel(start: string, granularity: ReportGranularity) {
  const date = parseCalendarDate(start);
  if (!date) throw new RangeError(`Tanggal tidak valid: ${start}`);
  if (granularity === "year") return String(date.getUTCFullYear());
  if (granularity === "month") {
    return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  }
  if (granularity === "day") {
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  }

  const end = parseCalendarDate(getPeriodEnd(start, "week"));
  if (!end) throw new RangeError(`Tanggal tidak valid: ${start}`);
  const sameMonth = date.getUTCMonth() === end.getUTCMonth() && date.getUTCFullYear() === end.getUTCFullYear();
  const startMonth = sameMonth
    ? String(date.getUTCDate())
    : new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      ...(date.getUTCFullYear() !== end.getUTCFullYear() ? { year: "numeric" } : {}),
      timeZone: "UTC",
    }).format(date);
  const endMonth = new Intl.DateTimeFormat("id-ID", {
    ...(sameMonth ? {} : { day: "numeric" as const }),
    month: "short",
    ...(date.getUTCFullYear() !== end.getUTCFullYear() ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(end);
  const endLabel = sameMonth ? `${end.getUTCDate()} ${endMonth}` : endMonth;
  const year = date.getUTCFullYear() === end.getUTCFullYear() ? ` ${end.getUTCFullYear()}` : "";
  return `Mgg ${getIsoWeekNumber(start)} · ${startMonth}–${endLabel}${year}`;
}

export function getBucketSqlExpression(granularity: ReportGranularity) {
  const localDate = "DATE_ADD(created_at, INTERVAL 7 HOUR)";
  if (granularity === "day") return `DATE(${localDate})`;
  if (granularity === "week") return `DATE_SUB(DATE(${localDate}), INTERVAL WEEKDAY(${localDate}) DAY)`;
  if (granularity === "month") return `STR_TO_DATE(DATE_FORMAT(${localDate}, '%Y-%m-01'), '%Y-%m-%d')`;
  return `STR_TO_DATE(DATE_FORMAT(${localDate}, '%Y-01-01'), '%Y-%m-%d')`;
}

export type AggregatedPeriod = {
  periodStart: string;
  income: string;
  expense: string;
  transactionCount: number;
};

export function fillReportSeries(
  from: string,
  to: string,
  granularity: ReportGranularity,
  rows: AggregatedPeriod[],
) {
  const rowByPeriod = new Map(rows.map((row) => [row.periodStart.slice(0, 10), row]));
  return getPeriodStarts(from, to, granularity).map((periodStart) => {
    const row = rowByPeriod.get(periodStart);
    const income = BigInt(row?.income ?? "0");
    const expense = BigInt(row?.expense ?? "0");
    return {
      periodStart,
      periodEnd: getPeriodEnd(periodStart, granularity),
      label: formatPeriodLabel(periodStart, granularity),
      income: income.toString(),
      expense: expense.toString(),
      net: (income - expense).toString(),
      transactionCount: row?.transactionCount ?? 0,
      averagePerTransaction: row && row.transactionCount > 0
        ? ((income + expense) / BigInt(row.transactionCount)).toString()
        : "0",
    };
  });
}
