import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { createReportXlsxStream, getReportFilename } from "@/lib/reports/export-xlsx";
import {
  assertReportConsistency,
  getReportByCategory,
  getReportSeries,
  getReportSnapshotId,
  getReportSummary,
} from "@/lib/reports/queries";
import { parseReportQueryParams, reportExportOptionsSchema } from "@/lib/reports/schema";

function validationMessage(issues: { path: PropertyKey[]; message: string }[]) {
  return issues.map((issue) => `${issue.path.join(".") || "parameter"}: ${issue.message}`).join(" ");
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();

  const url = new URL(request.url);
  const parsedParams = parseReportQueryParams(url.searchParams);
  if (!parsedParams.success) {
    return NextResponse.json({ error: validationMessage(parsedParams.error.issues) }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Opsi ekspor tidak valid." }, { status: 400 });
  }
  const parsedOptions = reportExportOptionsSchema.safeParse(body);
  if (!parsedOptions.success) {
    return NextResponse.json({ error: validationMessage(parsedOptions.error.issues) }, { status: 400 });
  }

  try {
    const params = { ...parsedParams.data, snapshotId: await getReportSnapshotId() };
    const [summary, series] = await Promise.all([
      getReportSummary(params),
      getReportSeries(params),
    ]);
    assertReportConsistency(summary, series);
    const categories = parsedOptions.data.includeCategories
      ? await getReportByCategory(params)
      : { income: [], expense: [] };
    const filename = getReportFilename(params.granularity, params.from, params.to);
    const { stream, completion } = createReportXlsxStream({
      params,
      summary,
      series,
      categories,
      includeTransactions: parsedOptions.data.includeTransactions,
      includeCategories: parsedOptions.data.includeCategories,
      filename,
      createdAt: new Date(),
    });
    void completion.catch((error: unknown) => console.error("Ekspor laporan Excel gagal diselesaikan.", error));
    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Ekspor laporan Excel gagal disiapkan.", error);
    return NextResponse.json({ error: "Laporan gagal disiapkan dari database." }, { status: 503 });
  }
}
