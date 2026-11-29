import { NextResponse } from "next/server";
import { getAdminSession, unauthorizedAdminResponse } from "@/lib/admin-auth";
import {
  checkAndResetTefaOfficers,
  getTefaAttendance,
  getTefaIncomeRecords,
  getTefaOfficers,
} from "@/lib/db";
import { createPetugasXlsxStream } from "@/lib/reports/petugas-xlsx";
import { isValidYmd } from "@/lib/tefa-petugas";

export async function POST(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }

  const body: unknown = await request.json().catch(() => ({}));
  const data = body && typeof body === "object" ? (body as Record<string, unknown>) : {};

  const from = typeof data.from === "string" && isValidYmd(data.from) ? data.from : undefined;
  const to = typeof data.to === "string" && isValidYmd(data.to) ? data.to : undefined;
  const statusFilter = typeof data.statusFilter === "string" ? data.statusFilter : "all";
  const searchKeyword = typeof data.searchKeyword === "string" ? data.searchKeyword.trim() : "";
  const includeAttendanceDetail = data.includeAttendanceDetail !== false;
  const includeIncomeSheet = data.includeIncomeSheet !== false;

  try {
    const cycleState = await checkAndResetTefaOfficers();
    const [officers, allAttendance, allIncomePeriods] = await Promise.all([
      getTefaOfficers(),
      getTefaAttendance(),
      getTefaIncomeRecords(),
    ]);

    const filteredAttendance = allAttendance.filter((item) => {
      if (from && item.date < from) return false;
      if (to && item.date > to) return false;
      if (statusFilter && statusFilter !== "all" && item.status !== statusFilter) return false;
      if (searchKeyword) {
        const kw = searchKeyword.toLowerCase();
        if (
          !item.officerName.toLowerCase().includes(kw) &&
          !item.notes.toLowerCase().includes(kw)
        ) {
          return false;
        }
      }
      return true;
    });

    const filteredIncome = allIncomePeriods.filter((period) => {
      if (from && period.periodEnd < from) return false;
      if (to && period.periodStart > to) return false;
      if (searchKeyword) {
        const kw = searchKeyword.toLowerCase();
        const matchesMember = period.members.some((m) => m.officerName.toLowerCase().includes(kw));
        if (!matchesMember && !period.notes.toLowerCase().includes(kw)) {
          return false;
        }
      }
      return true;
    });

    const rangeSuffix = from && to ? `${from}_${to}` : cycleState.jakartaToday;
    const filename = `laporan-petugas-tefa_${rangeSuffix}.xlsx`;

    const { stream, completion } = createPetugasXlsxStream({
      from,
      to,
      statusFilter,
      searchKeyword,
      includeAttendanceDetail,
      includeIncomeSheet,
      officers,
      attendance: filteredAttendance,
      incomePeriods: filteredIncome,
      anchorDates: allAttendance.map((a) => a.date),
      anchorPeriods: allIncomePeriods.map((p) => ({
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
      })),
      cycleState,
      createdAt: new Date(),
      filename,
    });

    void completion.catch((error: unknown) => {
      console.error("Ekspor Excel petugas gagal diselesaikan:", error);
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Gagal menyiapkan ekspor Excel petugas:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menyiapkan ekspor Excel petugas." },
      { status: 500 }
    );
  }
}
