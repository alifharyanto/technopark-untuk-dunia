import "server-only";

import type { RowDataPacket } from "mysql2/promise";
import { getDatabasePool } from "@/lib/db";
import {
  fillReportSeries,
  getBucketSqlExpression,
  getPeriodStarts,
  jakartaDateBoundaryToUtc,
  type AggregatedPeriod,
} from "@/lib/reports/periods";
import { REPORT_CATEGORY_ID, type ReportParams } from "@/lib/reports/schema";

type SummaryRow = RowDataPacket & {
  incomeCurrent: string | number | null;
  expenseCurrent: string | number | null;
  countCurrent: number | string | null;
  incomePrevious: string | number | null;
  expensePrevious: string | number | null;
  countPrevious: number | string | null;
};

type SeriesRow = RowDataPacket & AggregatedPeriod;
type CategoryRow = RowDataPacket & {
  type: "income" | "expense";
  transactionCount: number | string;
  total: string | number;
};
type TransactionRow = RowDataPacket & {
  id: string | number;
  type: "income" | "expense";
  amount: string | number;
  description: string;
  attachment: string | null;
  createdAt: string | Date;
};

export type ReportTransaction = {
  id: string;
  type: "income" | "expense";
  amount: string;
  description: string;
  attachment: string | null;
  createdAt: string;
};

export type ReportSummary = Awaited<ReturnType<typeof getReportSummary>>;
export type ReportSeries = Awaited<ReturnType<typeof getReportSeries>>;

function shiftDate(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function comparison(currentValue: bigint, previousValue: bigint) {
  const delta = currentValue - previousValue;
  return {
    amount: delta.toString(),
    percentBasisPoints: previousValue === BigInt(0)
      ? null
      : (delta * BigInt(10_000) / (previousValue < BigInt(0) ? -previousValue : previousValue)).toString(),
  };
}

function normalizeMoney(value: string | number | null) {
  return BigInt(value ?? 0).toString();
}

function buildWhere(params: ReportParams, from: string, to: string) {
  const conditions = ["created_at >= ?", "created_at < ?", "id <= ?"];
  const values: (string | number)[] = [
    jakartaDateBoundaryToUtc(from),
    jakartaDateBoundaryToUtc(to, true),
    params.snapshotId,
  ];
  if (params.type) {
    conditions.push("type = ?");
    values.push(params.type);
  }
  if (params.categoryIds.length && !params.categoryIds.includes(REPORT_CATEGORY_ID)) {
    conditions.push("1 = 0");
  }
  return { sql: conditions.join(" AND "), values };
}

export async function getReportSnapshotId() {
  const [rows] = await (await getDatabasePool()).query<RowDataPacket[]>(
    "SELECT COALESCE(MAX(id), 0) AS snapshotId FROM finance_transactions",
  );
  return String(rows[0].snapshotId);
}

export async function getReportSummary(params: ReportParams) {
  const rangeDays = Math.floor(
    (Date.parse(`${params.to}T00:00:00Z`) - Date.parse(`${params.from}T00:00:00Z`)) / 86_400_000,
  ) + 1;
  const previousFrom = shiftDate(params.from, -rangeDays);
  const previousTo = shiftDate(params.from, -1);
  const currentStartUtc = jakartaDateBoundaryToUtc(params.from);
  const currentEndUtc = jakartaDateBoundaryToUtc(params.to, true);
  const previousStartUtc = jakartaDateBoundaryToUtc(previousFrom);
  const previousEndUtc = jakartaDateBoundaryToUtc(previousTo, true);
  const whereConditions = ["created_at >= ?", "created_at < ?", "id <= ?"];
  const whereValues: (string | number)[] = [previousStartUtc, currentEndUtc, params.snapshotId];
  if (params.type) {
    whereConditions.push("type = ?");
    whereValues.push(params.type);
  }
  if (params.categoryIds.length && !params.categoryIds.includes(REPORT_CATEGORY_ID)) {
    whereConditions.push("1 = 0");
  }
  const [rows] = await (await getDatabasePool()).execute<SummaryRow[]>(
    `SELECT
       COALESCE(SUM(CASE WHEN created_at >= ? AND created_at < ? AND type = 'income' THEN amount ELSE 0 END), 0) AS incomeCurrent,
       COALESCE(SUM(CASE WHEN created_at >= ? AND created_at < ? AND type = 'expense' THEN amount ELSE 0 END), 0) AS expenseCurrent,
       COALESCE(SUM(CASE WHEN created_at >= ? AND created_at < ? THEN 1 ELSE 0 END), 0) AS countCurrent,
       COALESCE(SUM(CASE WHEN created_at >= ? AND created_at < ? AND type = 'income' THEN amount ELSE 0 END), 0) AS incomePrevious,
       COALESCE(SUM(CASE WHEN created_at >= ? AND created_at < ? AND type = 'expense' THEN amount ELSE 0 END), 0) AS expensePrevious,
       COALESCE(SUM(CASE WHEN created_at >= ? AND created_at < ? THEN 1 ELSE 0 END), 0) AS countPrevious
     FROM finance_transactions
     WHERE ${whereConditions.join(" AND ")}`,
    [
      currentStartUtc, currentEndUtc,
      currentStartUtc, currentEndUtc,
      currentStartUtc, currentEndUtc,
      previousStartUtc, previousEndUtc,
      previousStartUtc, previousEndUtc,
      previousStartUtc, previousEndUtc,
      ...whereValues,
    ],
  );
  const row = rows[0];
  const income = normalizeMoney(row.incomeCurrent);
  const expense = normalizeMoney(row.expenseCurrent);
  const previousIncome = normalizeMoney(row.incomePrevious);
  const previousExpense = normalizeMoney(row.expensePrevious);
  const net = (BigInt(income) - BigInt(expense)).toString();
  const previousNet = (BigInt(previousIncome) - BigInt(previousExpense)).toString();
  const periods = getPeriodStarts(params.from, params.to, params.granularity).length;
  const count = Number(row.countCurrent ?? 0);
  const previousCount = Number(row.countPrevious ?? 0);
  const averagePerPeriod = periods ? (BigInt(net) / BigInt(periods)).toString() : "0";
  return {
    totalIncome: income,
    totalExpense: expense,
    net,
    transactionCount: count,
    periodCount: periods,
    averageNetPerPeriod: averagePerPeriod,
    comparison: {
      income: comparison(BigInt(income), BigInt(previousIncome)),
      expense: comparison(BigInt(expense), BigInt(previousExpense)),
      net: comparison(BigInt(net), BigInt(previousNet)),
    },
    previous: {
      totalIncome: previousIncome,
      totalExpense: previousExpense,
      net: previousNet,
      transactionCount: previousCount,
    },
  };
}

export async function getReportSeries(params: ReportParams) {
  const bounds = buildWhere(params, params.from, params.to);
  const bucket = getBucketSqlExpression(params.granularity);
  const [rows] = await (await getDatabasePool()).execute<SeriesRow[]>(
    `SELECT ${bucket} AS periodStart,
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense,
       COUNT(*) AS transactionCount
     FROM finance_transactions
     WHERE ${bounds.sql}
     GROUP BY periodStart
     ORDER BY periodStart`,
    bounds.values,
  );
  return fillReportSeries(params.from, params.to, params.granularity, rows.map((row) => ({
    periodStart: String(row.periodStart).slice(0, 10),
    income: String(row.income),
    expense: String(row.expense),
    transactionCount: Number(row.transactionCount),
  })));
}

export function assertReportConsistency(
  summary: { totalIncome: string; totalExpense: string; transactionCount: number },
  series: { income: string; expense: string; transactionCount: number }[],
) {
  const seriesIncome = series.reduce((total, period) => total + BigInt(period.income), BigInt(0));
  const seriesExpense = series.reduce((total, period) => total + BigInt(period.expense), BigInt(0));
  const seriesCount = series.reduce((total, period) => total + period.transactionCount, 0);
  if (
    seriesIncome !== BigInt(summary.totalIncome)
    || seriesExpense !== BigInt(summary.totalExpense)
    || seriesCount !== summary.transactionCount
  ) {
    throw new Error("Agregasi seri laporan tidak konsisten dengan ringkasan transaksi.");
  }
}

export async function getReportByCategory(params: ReportParams) {
  if (params.categoryIds.length && !params.categoryIds.includes(REPORT_CATEGORY_ID)) return { income: [], expense: [] };
  const bounds = buildWhere(params, params.from, params.to);
  const [rows] = await (await getDatabasePool()).execute<CategoryRow[]>(
    `SELECT type, COUNT(*) AS transactionCount, COALESCE(SUM(amount), 0) AS total
     FROM finance_transactions
     WHERE ${bounds.sql}
     GROUP BY type`,
    bounds.values,
  );
  const totalByType = {
    income: BigInt(0),
    expense: BigInt(0),
  };
  for (const row of rows) totalByType[row.type] = BigInt(row.total);
  const mapType = (type: "income" | "expense") => {
    const row = rows.find((item) => item.type === type);
    if (!row) return [];
    return [{
      categoryId: REPORT_CATEGORY_ID,
      name: "Belum dikategorikan",
      transactionCount: Number(row.transactionCount),
      total: BigInt(row.total).toString(),
      percentBasisPoints: totalByType[type] === BigInt(0)
        ? "0"
        : (BigInt(row.total) * BigInt(10_000) / totalByType[type]).toString(),
    }];
  };
  return { income: mapType("income"), expense: mapType("expense") };
}

function mapTransaction(row: TransactionRow): ReportTransaction {
  const dateTime = row.createdAt instanceof Date ? row.createdAt.toISOString() : `${String(row.createdAt).replace(" ", "T")}Z`;
  return {
    id: String(row.id),
    type: row.type,
    amount: String(row.amount),
    description: row.description,
    attachment: row.attachment,
    createdAt: new Date(dateTime).toISOString(),
  };
}

async function getTransactionCount(params: ReportParams) {
  const bounds = buildWhere(params, params.from, params.to);
  const [rows] = await (await getDatabasePool()).query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM finance_transactions WHERE ${bounds.sql}`,
    bounds.values,
  );
  return Number(rows[0].total);
}

export async function getReportTransactions(params: ReportParams) {
  const bounds = buildWhere(params, params.from, params.to);
  const safePageSize = Math.max(1, Math.min(100, Math.floor(Number(params.pageSize) || 20)));
  const offset = Math.max(0, Math.floor((Number(params.page) - 1) * safePageSize));
  const pool = await getDatabasePool();
  const [rows] = await pool.query<TransactionRow[]>(
    `SELECT id, type, amount, description, attachment, created_at AS createdAt
     FROM finance_transactions
     WHERE ${bounds.sql}
     ORDER BY created_at DESC, id DESC
     LIMIT ${safePageSize} OFFSET ${offset}`,
    bounds.values,
  );
  const total = await getTransactionCount(params);
  return {
    transactions: rows.map(mapTransaction),
    page: params.page,
    pageSize: params.pageSize,
    total,
    hasMore: offset + rows.length < total,
  };
}

export async function getReportTransactionBatch(params: ReportParams, afterId: string, maxId: string, batchSize = 1000) {
  const bounds = buildWhere(params, params.from, params.to);
  const safeBatchSize = Math.max(1, Math.min(5000, Math.floor(Number(batchSize) || 1000)));
  const pool = await getDatabasePool();
  const [rows] = await pool.query<TransactionRow[]>(
    `SELECT id, type, amount, description, attachment, created_at AS createdAt
     FROM finance_transactions
     WHERE ${bounds.sql} AND id > ? AND id <= ?
     ORDER BY id
     LIMIT ${safeBatchSize}`,
    [...bounds.values, afterId, maxId],
  );
  return rows.map(mapTransaction);
}
