import "server-only";

import { getReportTransactionBatch, type ReportTransaction } from "@/lib/reports/queries";
import type { ReportParams } from "@/lib/reports/schema";
import { createReportWorkbookStream, type ReportExportInput } from "@/lib/reports/xlsx-workbook";

const TRANSACTION_BATCH_SIZE = 1000;

async function* reportTransactions(params: ReportParams): AsyncGenerator<ReportTransaction> {
  let afterId = "0";
  while (true) {
    const batch = await getReportTransactionBatch(params, afterId, params.snapshotId, TRANSACTION_BATCH_SIZE);
    if (!batch.length) return;
    for (const transaction of batch) {
      afterId = transaction.id;
      yield transaction;
    }
    if (batch.length < TRANSACTION_BATCH_SIZE) return;
  }
}

type ReportExportRequest = Omit<ReportExportInput, "transactions">;

export function createReportXlsxStream(input: ReportExportRequest) {
  return createReportWorkbookStream({ ...input, transactions: reportTransactions(input.params) });
}

export { getReportFilename } from "@/lib/reports/xlsx-workbook";
