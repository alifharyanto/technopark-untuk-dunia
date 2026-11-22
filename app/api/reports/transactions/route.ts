import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { getReportSnapshotId, getReportTransactions } from "@/lib/reports/queries";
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
    return NextResponse.json(await getReportTransactions(params));
  } catch (error) {
    console.error("Rincian transaksi laporan gagal dimuat.", error);
    return NextResponse.json({ error: "Rincian transaksi gagal dimuat dari database." }, { status: 503 });
  }
}
