import { z } from "zod";
import { getPeriodStarts, parseCalendarDate, type ReportGranularity } from "@/lib/reports/periods";

export const REPORT_CATEGORY_ID = "uncategorized";

const calendarDateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
  .refine((value) => parseCalendarDate(value) !== null, "Tanggal kalender tidak valid.");

const granularitySchema = z.enum(["day", "week", "month", "year"]);

export const reportQuerySchema = z.object({
  granularity: granularitySchema.default("month"),
  from: calendarDateSchema,
  to: calendarDateSchema,
  type: z.enum(["income", "expense"]).optional(),
  categoryIds: z.array(z.literal(REPORT_CATEGORY_ID)).max(1).default([]),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
}).superRefine((value, context) => {
  const from = parseCalendarDate(value.from);
  const to = parseCalendarDate(value.to);
  if (!from || !to || from > to) {
    context.addIssue({ code: "custom", path: ["to"], message: "Tanggal akhir harus sama dengan atau setelah tanggal awal." });
    return;
  }
  const periodCount = getPeriodStarts(value.from, value.to, value.granularity).length;
  const maxPeriods: Record<ReportGranularity, number> = { day: 366, week: 104, month: 120, year: 50 };
  if (periodCount > maxPeriods[value.granularity]) {
    context.addIssue({
      code: "custom",
      path: ["to"],
      message: `Rentang ${value.granularity} maksimal ${maxPeriods[value.granularity]} periode.`,
    });
  }
});

export const reportExportOptionsSchema = z.object({
  includeTransactions: z.boolean().default(true),
  includeCategories: z.boolean().default(true),
});

export type ReportQuery = z.infer<typeof reportQuerySchema>;
export type ReportExportOptions = z.infer<typeof reportExportOptionsSchema>;

export type ReportParams = ReportQuery & {
  snapshotId: string;
};

export function parseReportQueryParams(searchParams: URLSearchParams) {
  const categoryIds = searchParams.get("categoryIds")?.split(",").filter(Boolean) ?? [];
  return reportQuerySchema.safeParse({
    granularity: searchParams.get("granularity") ?? undefined,
    from: searchParams.get("from"),
    to: searchParams.get("to"),
    type: searchParams.get("type") || undefined,
    categoryIds,
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  });
}
