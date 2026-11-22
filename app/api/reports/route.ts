import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { assertReportConsistency, getReportByCategory, getReportSeries, getReportSnapshotId, getReportSummary } from "@/lib/reports/queries";
import { parseReportQueryParams } from "@/lib/reports/schema";

function validationMessage(issues: { path: PropertyKey[]; message: string }[]) {
  return issues.map((issue) => `${issue.path.join(".") || "parameter"}: ${issue.message}`).join(" ");
}

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  const parsed = parseReportQueryParams(new URL(request.url).searchParams);
  if (!parsed.success) {
    return NextResponse.json({ error: validationMessage(parsed.error.issues) }, { status: 400 });
  }

  try {
    const params = { ...parsed.data, snapshotId: await getReportSnapshotId() };
    const [summary, series, categories] = await Promise.all([
      getReportSummary(params),
      getReportSeries(params),
      getReportByCategory(params),
    ]);
    assertReportConsistency(summary, series);
    return NextResponse.json({ summary, series, categories });
  } catch (error) {
    console.error("Laporan keuangan gagal dihitung.", error);
    return NextResponse.json({ error: "Laporan gagal dimuat dari database." }, { status: 503 });
  }
}
