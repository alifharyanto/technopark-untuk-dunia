import { NextResponse } from "next/server";
import { getAdminSession, unauthorizedAdminResponse } from "@/lib/admin-auth";
import {
  addTefaOfficer,
  checkAndResetTefaOfficers,
  deleteTefaIncomePeriod,
  deleteTefaOfficer,
  getTefaAttendance,
  getTefaIncomeRecords,
  getTefaOfficers,
  resetTefaOfficersCycleNow,
  saveTefaAttendanceBatch,
  saveTefaIncomePeriod,
  type TefaAttendanceStatus,
} from "@/lib/db";
import { getJakartaNowParts, isValidYmd } from "@/lib/tefa-petugas";

export async function GET(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }

  const url = new URL(request.url);
  const action = url.searchParams.get("action") || "all";
  const startDate = url.searchParams.get("startDate") || undefined;
  const endDate = url.searchParams.get("endDate") || undefined;

  try {
    const cycleState = await checkAndResetTefaOfficers();

    if (action === "officers") {
      const officers = await getTefaOfficers();
      return NextResponse.json({ officers, cycleState, currentRole: session.role });
    }

    if (action === "attendance") {
      const attendance = await getTefaAttendance(startDate, endDate);
      return NextResponse.json({ attendance, cycleState, currentRole: session.role });
    }

    if (action === "income") {
      const incomePeriods = await getTefaIncomeRecords(startDate, endDate);
      return NextResponse.json({ incomePeriods, cycleState, currentRole: session.role });
    }

    const [officers, attendance, incomePeriods] = await Promise.all([
      getTefaOfficers(),
      getTefaAttendance(startDate, endDate),
      getTefaIncomeRecords(startDate, endDate),
    ]);
    return NextResponse.json({
      officers,
      attendance,
      incomePeriods,
      cycleState,
      currentRole: session.role,
    });
  } catch (error) {
    console.error("Gagal mengambil data petugas:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal mengambil data petugas" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }

  const body: unknown = await request.json().catch(() => null);
  const data = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const action = typeof data.action === "string" ? data.action : "";

  try {
    if (action === "add_officer") {
      const name = typeof data.name === "string" ? data.name.trim() : "";
      const classUnit = typeof data.classUnit === "string" ? data.classUnit.trim() : "";
      const phone = typeof data.phone === "string" ? data.phone.trim() : "";

      if (!name) {
        return NextResponse.json({ error: "Nama petugas wajib diisi." }, { status: 400 });
      }

      const officer = await addTefaOfficer(name, classUnit, phone);
      return NextResponse.json({ success: true, officer });
    }

    if (action === "delete_officer") {
      const id = typeof data.id === "number" ? data.id : 0;
      if (!id) {
        return NextResponse.json({ error: "ID petugas tidak valid." }, { status: 400 });
      }
      await deleteTefaOfficer(id);
      return NextResponse.json({ success: true });
    }

    if (action === "reset_cycle_now") {
      const cycleState = await resetTefaOfficersCycleNow();
      return NextResponse.json({ success: true, cycleState });
    }

    if (action === "save_attendance") {
      const rawRecords = Array.isArray(data.records) ? data.records : [];
      const validStatuses: TefaAttendanceStatus[] = ["hadir", "izin", "sakit", "alfa"];
      const todayWib = getJakartaNowParts().dateStr;

      const records = rawRecords
        .map((r: unknown) => {
          const item = r && typeof r === "object" ? (r as Record<string, unknown>) : {};
          const officerName = typeof item.officerName === "string" ? item.officerName.trim() : "";
          const date = typeof item.date === "string" ? item.date.trim() : "";
          const rawStatus = typeof item.status === "string" ? item.status.toLowerCase() : "hadir";
          const status = validStatuses.includes(rawStatus as TefaAttendanceStatus)
            ? (rawStatus as TefaAttendanceStatus)
            : "hadir";
          const notes = typeof item.notes === "string" ? item.notes.trim() : "";
          return {
            officerName,
            date,
            status,
            notes,
            recordedBy: session.username,
          };
        })
        .filter((r) => Boolean(r.officerName && r.date));

      if (records.length === 0) {
        return NextResponse.json({ error: "Tidak ada data absensi valid untuk disimpan." }, { status: 400 });
      }

      const invalidFuture = records.find((r) => r.date > todayWib);
      if (invalidFuture) {
        return NextResponse.json(
          {
            error: `Tidak dapat mengisi absensi untuk tanggal mendatang (${invalidFuture.date}). Absensi hanya dibuka untuk hari ini (${todayWib}).`,
          },
          { status: 400 }
        );
      }

      const invalidPast = records.find((r) => r.date !== todayWib);
      if (invalidPast) {
        return NextResponse.json(
          {
            error: `Absensi hanya dapat diisi untuk hari ini (${todayWib}). Tanggal ${invalidPast.date} sudah terkunci.`,
          },
          { status: 400 }
        );
      }

      await saveTefaAttendanceBatch(records);
      return NextResponse.json({ success: true, count: records.length, date: todayWib });
    }

    if (action === "save_income") {
      const periodStart = typeof data.periodStart === "string" ? data.periodStart.trim() : "";
      const periodEnd = typeof data.periodEnd === "string" ? data.periodEnd.trim() : "";
      const netBalance = typeof data.netBalance === "number" ? data.netBalance : Number(data.netBalance);
      const notes = typeof data.notes === "string" ? data.notes.trim() : "";
      const rawMembers = Array.isArray(data.members) ? data.members : [];

      if (!isValidYmd(periodStart) || !isValidYmd(periodEnd) || periodStart > periodEnd) {
        return NextResponse.json({ error: "Rentang tanggal periode income tidak valid." }, { status: 400 });
      }
      if (!Number.isFinite(netBalance) || netBalance < 0) {
        return NextResponse.json({ error: "Nominal hasil akhir keuangan harus berupa angka >= 0." }, { status: 400 });
      }

      const members = rawMembers
        .map((m: unknown) => {
          const item = m && typeof m === "object" ? (m as Record<string, unknown>) : {};
          return {
            officerName: typeof item.officerName === "string" ? item.officerName.trim() : "",
            daysPresent: Number(item.daysPresent || 0),
            performancePercent: Number(item.performancePercent ?? 0),
            capitalAmount: Number(item.capitalAmount || 0),
          };
        })
        .filter((m) => m.officerName.length > 0);

      if (members.length === 0) {
        return NextResponse.json({ error: "Daftar petugas untuk perhitungan income tidak boleh kosong." }, { status: 400 });
      }

      const saved = await saveTefaIncomePeriod({
        periodStart,
        periodEnd,
        netBalance,
        notes,
        recordedBy: session.username,
        members,
      });

      return NextResponse.json({ success: true, period: saved });
    }

    if (action === "delete_income") {
      const id = typeof data.id === "number" ? data.id : Number(data.id);
      if (!Number.isFinite(id) || id <= 0) {
        return NextResponse.json({ error: "ID periode income tidak valid." }, { status: 400 });
      }
      await deleteTefaIncomePeriod(id);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (error) {
    console.error("Gagal memproses data petugas:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memproses data petugas" },
      { status: 500 }
    );
  }
}
