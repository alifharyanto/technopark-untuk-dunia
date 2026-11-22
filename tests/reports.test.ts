import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import ExcelJS from "exceljs";
import {
  fillReportSeries,
  formatPeriodLabel,
  getPeriodStarts,
  jakartaDateBoundaryToUtc,
  utcDateTimeToJakartaDate,
} from "../lib/reports/periods";
import { reportQuerySchema } from "../lib/reports/schema";
import { createReportWorkbookStream } from "../lib/reports/xlsx-workbook";

test("keuangan mengelompokkan waktu UTC ke tanggal Asia/Jakarta sebelum tengah malam", () => {
  assert.equal(utcDateTimeToJakartaDate("2026-11-19 16:30:00.000"), "2026-11-19");
  assert.equal(utcDateTimeToJakartaDate("2026-11-19 17:00:00.000"), "2026-11-20");
  assert.equal(jakartaDateBoundaryToUtc("2026-11-19"), "2026-11-18 17:00:00.000");
  assert.equal(jakartaDateBoundaryToUtc("2026-11-19", true), "2026-11-19 17:00:00.000");
});

test("rentang harian satu tanggal tetap menghasilkan satu periode", () => {
  assert.deepEqual(getPeriodStarts("2026-11-19", "2026-11-19", "day"), ["2026-11-19"]);
});

test("rentang harian melewati Februari tahun kabisat tanpa kehilangan tanggal", () => {
  assert.deepEqual(
    getPeriodStarts("2024-02-28", "2024-03-01", "day"),
    ["2024-02-28", "2024-02-29", "2024-03-01"],
  );
});

test("bucket mingguan dimulai Senin dan memakai nomor minggu ISO", () => {
  const starts = getPeriodStarts("2026-11-15", "2026-11-16", "week");
  assert.deepEqual(starts, ["2026-11-09", "2026-11-16"]);
  assert.equal(formatPeriodLabel(starts[0], "week"), "Mgg 46 · 9–15 Nov 2026");
});

test("rentang bulanan dan tahunan melintasi batas tahun secara kronologis", () => {
  assert.deepEqual(
    getPeriodStarts("2025-12-31", "2026-01-01", "month"),
    ["2025-12-01", "2026-01-01"],
  );
  assert.deepEqual(
    getPeriodStarts("2025-12-31", "2026-01-01", "year"),
    ["2025-01-01", "2026-01-01"],
  );
});

test("periode kosong tetap ada dan nominal dihitung sebagai integer", () => {
  const result = fillReportSeries("2026-11-01", "2026-11-03", "day", [
    { periodStart: "2026-11-01", income: "9007199254740991", expense: "1", transactionCount: 2 },
    { periodStart: "2026-11-03", income: "0", expense: "750", transactionCount: 1 },
  ]);
  assert.deepEqual(result.map((period) => period.income), ["9007199254740991", "0", "0"]);
  assert.deepEqual(result.map((period) => period.expense), ["1", "0", "750"]);
  assert.deepEqual(result.map((period) => period.net), ["9007199254740990", "0", "-750"]);
  assert.equal(result[1].transactionCount, 0);
});

test("validasi laporan membatasi rentang harian dan menolak tanggal kalender yang salah", () => {
  const tooManyDays = reportQuerySchema.safeParse({
    granularity: "day",
    from: "2025-01-01",
    to: "2026-01-02",
  });
  assert.equal(tooManyDays.success, false);

  const invalidDate = reportQuerySchema.safeParse({
    granularity: "day",
    from: "2026-02-29",
    to: "2026-02-29",
  });
  assert.equal(invalidDate.success, false);
});

test("workbook mengekspor transaksi yang sama dengan ringkasan dan mengamankan teks formula", async () => {
  async function* transactions() {
    yield {
      id: "1",
      type: "income" as const,
      amount: "25000",
      description: ' \t=HYPERLINK("https://example.test")',
      attachment: null,
      createdAt: "2026-11-19T02:00:00.000Z",
    };
    yield {
      id: "2",
      type: "expense" as const,
      amount: "5000",
      description: "Beli kabel",
      attachment: null,
      createdAt: "2026-11-19T03:00:00.000Z",
    };
  }

  const { stream, completion } = createReportWorkbookStream({
    params: {
      granularity: "day",
      from: "2026-11-19",
      to: "2026-11-19",
      categoryIds: [],
      page: 1,
      pageSize: 20,
      snapshotId: "2",
    },
    summary: {
      totalIncome: "25000",
      totalExpense: "5000",
      net: "20000",
      transactionCount: 2,
      periodCount: 1,
      averageNetPerPeriod: "20000",
      comparison: {
        income: { amount: "25000", percentBasisPoints: null },
        expense: { amount: "5000", percentBasisPoints: null },
        net: { amount: "20000", percentBasisPoints: null },
      },
      previous: { totalIncome: "0", totalExpense: "0", net: "0", transactionCount: 0 },
    },
    series: [{
      periodStart: "2026-11-19",
      periodEnd: "2026-11-19",
      label: "19 Nov 2026",
      income: "25000",
      expense: "5000",
      net: "20000",
      transactionCount: 2,
      averagePerTransaction: "15000",
    }],
    categories: {
      income: [{ categoryId: "uncategorized", name: "Belum dikategorikan", transactionCount: 1, total: "25000", percentBasisPoints: "10000" }],
      expense: [{ categoryId: "uncategorized", name: "Belum dikategorikan", transactionCount: 1, total: "5000", percentBasisPoints: "10000" }],
    },
    includeTransactions: true,
    includeCategories: true,
    filename: "laporan-keuangan_day_2026-11-19_2026-11-19.xlsx",
    createdAt: new Date("2026-11-20T00:00:00.000Z"),
    transactions: transactions(),
  });

  const chunks: Uint8Array[] = [];
  const reader = stream.getReader();
  while (true) {
    const result = await reader.read();
    if (result.done) break;
    chunks.push(result.value);
  }
  await completion;

  const workbook = new ExcelJS.Workbook();
  const temporaryDirectory = await mkdtemp(join(tmpdir(), "reports-xlsx-"));
  const filePath = join(temporaryDirectory, "report.xlsx");
  try {
    await writeFile(filePath, Buffer.concat(chunks));
    await workbook.xlsx.readFile(filePath);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
  const transactionSheet = workbook.getWorksheet("Transaksi");
  assert.ok(transactionSheet);
  assert.equal(transactionSheet.rowCount, 4);
  assert.equal(transactionSheet.getCell("G2").value, `' \t=HYPERLINK("https://example.test")`);
  assert.equal(transactionSheet.getCell("J4").formula, "SUBTOTAL(109,J2:J3)");

  const summarySheet = workbook.getWorksheet("Ringkasan");
  assert.ok(summarySheet);
  assert.equal(summarySheet.getCell("C15").formula, "COUNTA('Transaksi'!D2:D3)");
  assert.equal(summarySheet.getCell("C15").result, 2);
  assert.ok(workbook.getWorksheet("Per Kategori"));
});
