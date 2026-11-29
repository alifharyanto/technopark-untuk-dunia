import ExcelJS from "exceljs";
import { PassThrough, Readable } from "node:stream";
import type { TefaAttendanceRecord, TefaCycleState, TefaIncomePeriodRecord, TefaOfficer } from "@/lib/db";
import {
  buildThreeDayCycles,
  findCycleForDate,
  formatCycleRangeLabel,
  formatDateIdWithDay,
  getCyclePastelColor,
  type ThreeDayCycleGroup,
} from "@/lib/tefa-petugas";

const COLORS = {
  ink: "FF0C0A09",
  secondary: "FF57534E",
  border: "FFE7E5E4",
  warmWhite: "FFFAFAF9",
  stone: "FFF5F5F4",
  accent: "FF2F5BFF",
  green: "FF166534",
  blue: "FF075985",
  amber: "FF9A3412",
  red: "FF991B1B",
  white: "FFFFFFFF",
} as const;

const RUPIAH_FORMAT = '"Rp" #,##0;[Red]-"Rp" #,##0;"Rp" 0';

export interface PetugasExportInput {
  from?: string;
  to?: string;
  statusFilter?: string;
  searchKeyword?: string;
  includeAttendanceDetail: boolean;
  includeIncomeSheet: boolean;
  officers: TefaOfficer[];
  attendance: TefaAttendanceRecord[];
  incomePeriods: TefaIncomePeriodRecord[];
  anchorDates?: string[];
  anchorPeriods?: Array<{ periodStart: string; periodEnd: string }>;
  cycleState: TefaCycleState;
  createdAt: Date;
  filename: string;
}

function safeText(value: string): string {
  const trimmed = (value || "").trim();
  return /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
}

function styleHeaderRow(row: ExcelJS.Row, rightAlignFromCol = 99) {
  row.height = 26;
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.ink } };
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: COLORS.white } };
    cell.alignment = {
      vertical: "middle",
      horizontal: colNumber >= rightAlignFromCol ? "right" : "left",
    };
    cell.border = { bottom: { style: "thin", color: { argb: COLORS.ink } } };
  });
}

function stylePastelRow(row: ExcelJS.Row, pastelArgb: string, borderArgb: string = COLORS.border) {
  row.height = 22;
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: pastelArgb } };
    cell.font = { name: "Calibri", size: 11, color: { argb: COLORS.ink } };
    cell.alignment = { vertical: "middle" };
    cell.border = {
      bottom: { style: "thin", color: { argb: borderArgb } },
      top: { style: "thin", color: { argb: borderArgb } },
    };
  });
}

function styleTotalRow(row: ExcelJS.Row) {
  row.height = 24;
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.stone } };
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: COLORS.ink } };
    cell.border = {
      top: { style: "medium", color: { argb: COLORS.ink } },
      bottom: { style: "thin", color: { argb: COLORS.border } },
    };
    cell.alignment = { vertical: "middle" };
  });
}

function statusDisplay(status: string): { label: string; colorArgb: string } {
  switch (status) {
    case "hadir":
      return { label: "Hadir", colorArgb: COLORS.green };
    case "izin":
      return { label: "Izin", colorArgb: COLORS.blue };
    case "sakit":
      return { label: "Sakit", colorArgb: COLORS.amber };
    case "alfa":
      return { label: "Alfa", colorArgb: COLORS.red };
    default:
      return { label: status, colorArgb: COLORS.ink };
  }
}

function addSummaryAndCycleSheet(
  workbook: ExcelJS.stream.xlsx.WorkbookWriter,
  input: PetugasExportInput,
  cycles: ThreeDayCycleGroup[]
) {
  const sheet = workbook.addWorksheet("Ringkasan & Siklus", {
    properties: { tabColor: { argb: COLORS.accent } },
    views: [{ state: "frozen", ySplit: 14, showGridLines: false }],
  });

  sheet.columns = [
    { width: 20 }, // A: Siklus
    { width: 26 }, // B: Rentang Tanggal
    { width: 18 }, // C: Warna Penanda
    { width: 14 }, // D: Petugas Unik
    { width: 11 }, // E: Hadir
    { width: 11 }, // F: Izin
    { width: 11 }, // G: Sakit
    { width: 11 }, // H: Alfa
    { width: 14 }, // I: Kehadiran (%)
    { width: 22 }, // J: Saldo Bersih (Rp)
    { width: 22 }, // K: Total Dibagikan (Rp)
  ];

  sheet.mergeCells("A1:K1");
  sheet.mergeCells("A2:K2");
  sheet.getCell("A1").value = "LAPORAN ABSENSI & INCOME PETUGAS TEFA";
  sheet.getCell("A1").font = { name: "Calibri", size: 17, bold: true, color: { argb: COLORS.ink } };
  sheet.getRow(1).height = 28;

  sheet.getCell("A2").value = "Untuk Dunia · Kode Warna Pastel per Siklus 3 Hari";
  sheet.getCell("A2").font = { name: "Calibri", size: 11, color: { argb: COLORS.secondary } };
  sheet.getRow(2).height = 20;

  const rangeText = input.from && input.to
    ? formatCycleRangeLabel(input.from, input.to)
    : "Semua Riwayat Tercatat";

  const hadir = input.attendance.filter((a) => a.status === "hadir").length;
  const izin = input.attendance.filter((a) => a.status === "izin").length;
  const sakit = input.attendance.filter((a) => a.status === "sakit").length;
  const alfa = input.attendance.filter((a) => a.status === "alfa").length;
  const totalAbs = hadir + izin + sakit + alfa;
  const ratePct = totalAbs > 0 ? Math.round((hadir / totalAbs) * 1000) / 10 : 0;

  const totalNetIncome = input.incomePeriods.reduce((s, p) => s + p.netBalance, 0);
  const totalCapital = input.incomePeriods.reduce((s, p) => s + p.totalCapital, 0);
  const totalDistributed = input.incomePeriods.reduce((s, p) => s + p.totalDistributed, 0);

  const metaRows: Array<[string, string | number, boolean?]> = [
    ["Rentang Laporan", rangeText],
    ["Filter Status", input.statusFilter && input.statusFilter !== "all" ? input.statusFilter.toUpperCase() : "Semua Status"],
    ["Cari Petugas", input.searchKeyword ? safeText(input.searchKeyword) : "Semua Petugas"],
    ["Dibuat Pada (WIB)", input.createdAt.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })],
    ["Ringkasan Kehadiran", `Hadir: ${hadir} · Izin: ${izin} · Sakit: ${sakit} · Alfa: ${alfa} (${ratePct}% Hadir)`],
    ["Total Saldo Keuangan TEFA", totalNetIncome, true],
    ["Total Modal Petugas", totalCapital, true],
    ["Total Income Dibagikan", totalDistributed, true],
  ];

  metaRows.forEach(([label, val, isMoney], idx) => {
    const r = sheet.getRow(4 + idx);
    r.height = 20;
    r.getCell(1).value = label;
    r.getCell(1).font = { name: "Calibri", size: 10, color: { argb: COLORS.secondary } };
    sheet.mergeCells(`B${4 + idx}:D${4 + idx}`);
    r.getCell(2).value = val;
    r.getCell(2).font = { name: "Calibri", size: 11, bold: true, color: { argb: COLORS.ink } };
    if (isMoney) {
      r.getCell(2).numFmt = RUPIAH_FORMAT;
      r.getCell(2).alignment = { horizontal: "left", vertical: "middle" };
    }
  });

  // Table header at row 14
  while (sheet.lastRow && sheet.lastRow.number < 13) {
    sheet.addRow([]).commit();
  }
  const header = sheet.addRow([
    "Siklus",
    "Rentang Tanggal",
    "Warna Penanda",
    "Petugas",
    "Hadir",
    "Izin",
    "Sakit",
    "Alfa",
    "Kehadiran (%)",
    "Saldo Bersih (Rp)",
    "Income Dibagikan (Rp)",
  ]);
  styleHeaderRow(header, 4);
  header.commit();

  const sortedCyclesDesc = [...cycles].sort((a, b) => b.cycleStart.localeCompare(a.cycleStart));

  let sumH = 0;
  let sumI = 0;
  let sumS = 0;
  let sumA = 0;
  let sumNet = 0;
  let sumDist = 0;

  for (const cycle of sortedCyclesDesc) {
    const items = input.attendance.filter(
      (a) => a.date >= cycle.cycleStart && a.date <= cycle.cycleEnd
    );
    const income = input.incomePeriods.find(
      (p) => p.periodStart === cycle.cycleStart && p.periodEnd === cycle.cycleEnd
    );
    if (items.length === 0 && !income) continue;

    const uniqueNames = new Set(items.map((i) => i.officerName));
    const cH = items.filter((i) => i.status === "hadir").length;
    const cI = items.filter((i) => i.status === "izin").length;
    const cS = items.filter((i) => i.status === "sakit").length;
    const cA = items.filter((i) => i.status === "alfa").length;
    const cTot = cH + cI + cS + cA;
    const cRate = cTot > 0 ? Math.round((cH / cTot) * 1000) / 1000 : 0;

    sumH += cH;
    sumI += cI;
    sumS += cS;
    sumA += cA;
    if (income) {
      sumNet += income.netBalance;
      sumDist += income.totalDistributed;
    }

    const row = sheet.addRow([
      `Siklus #${cycle.cycleIndex + 1}`,
      cycle.label,
      cycle.color.name,
      uniqueNames.size,
      cH,
      cI,
      cS,
      cA,
      cRate,
      income ? income.netBalance : 0,
      income ? income.totalDistributed : 0,
    ]);
    stylePastelRow(row, cycle.color.excelArgb, cycle.color.excelAccentArgb);
    row.getCell(1).font = { name: "Calibri", size: 11, bold: true, color: { argb: COLORS.ink } };
    row.getCell(3).font = { name: "Calibri", size: 10, italic: true, color: { argb: COLORS.secondary } };
    for (const col of [4, 5, 6, 7, 8, 9, 10, 11]) {
      row.getCell(col).alignment = { horizontal: "right", vertical: "middle" };
    }
    row.getCell(9).numFmt = "0.0%";
    row.getCell(10).numFmt = RUPIAH_FORMAT;
    row.getCell(11).numFmt = RUPIAH_FORMAT;
    row.commit();
  }

  const grandTot = sumH + sumI + sumS + sumA;
  const grandRate = grandTot > 0 ? sumH / grandTot : 0;
  const totalRow = sheet.addRow([
    "TOTAL",
    "",
    "",
    "",
    sumH,
    sumI,
    sumS,
    sumA,
    grandRate,
    sumNet,
    sumDist,
  ]);
  styleTotalRow(totalRow);
  for (const col of [5, 6, 7, 8, 9, 10, 11]) {
    totalRow.getCell(col).alignment = { horizontal: "right", vertical: "middle" };
  }
  totalRow.getCell(9).numFmt = "0.0%";
  totalRow.getCell(10).numFmt = RUPIAH_FORMAT;
  totalRow.getCell(11).numFmt = RUPIAH_FORMAT;
  totalRow.commit();

  sheet.commit();
}

function addAttendanceSheet(
  workbook: ExcelJS.stream.xlsx.WorkbookWriter,
  input: PetugasExportInput,
  cycles: ThreeDayCycleGroup[]
) {
  const sheet = workbook.addWorksheet("Absensi Harian", {
    properties: { tabColor: { argb: COLORS.green } },
    views: [{ state: "frozen", ySplit: 4, showGridLines: false }],
  });

  sheet.columns = [
    { width: 26 }, // A: Siklus 3 Hari
    { width: 14 }, // B: Tanggal
    { width: 22 }, // C: Hari & Tanggal
    { width: 26 }, // D: Nama Petugas
    { width: 20 }, // E: Kelas / Unit
    { width: 14 }, // F: Status
    { width: 32 }, // G: Catatan
    { width: 18 }, // H: Dicatat Oleh
  ];

  sheet.mergeCells("A1:H1");
  sheet.mergeCells("A2:H2");
  sheet.getCell("A1").value = "DETAIL ABSENSI HARIAN PETUGAS TEFA";
  sheet.getCell("A1").font = { name: "Calibri", size: 16, bold: true, color: { argb: COLORS.ink } };
  sheet.getRow(1).height = 28;
  sheet.getCell("A2").value = "Setiap blok siklus 3 hari diberi warna pastel berbeda agar mudah dibedakan.";
  sheet.getCell("A2").font = { name: "Calibri", size: 11, color: { argb: COLORS.secondary } };
  sheet.getRow(2).height = 20;
  sheet.getRow(3).height = 10;

  const header = sheet.addRow([
    "Siklus 3 Hari",
    "Tanggal",
    "Hari & Tanggal",
    "Nama Petugas",
    "Kelas / Unit",
    "Status",
    "Catatan",
    "Dicatat Oleh",
  ]);
  styleHeaderRow(header);
  header.commit();

  const officerMap = new Map<string, TefaOfficer>();
  for (const o of input.officers) {
    officerMap.set(o.name, o);
  }

  // Group and sort: newest cycle first, dates ascending within cycle, officer name ascending
  const sorted = [...input.attendance].sort((a, b) => {
    const ca = findCycleForDate(a.date, cycles);
    const cb = findCycleForDate(b.date, cycles);
    const caStart = ca?.cycleStart ?? a.date;
    const cbStart = cb?.cycleStart ?? b.date;
    if (caStart !== cbStart) return cbStart.localeCompare(caStart);
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.officerName.localeCompare(b.officerName);
  });

  if (sorted.length === 0) {
    const emptyRow = sheet.addRow(["Tidak ada data absensi pada filter ini.", "", "", "", "", "", "", ""]);
    emptyRow.commit();
    sheet.commit();
    return;
  }

  for (const item of sorted) {
    const cycle = findCycleForDate(item.date, cycles);
    const pastel = cycle ? cycle.color : getCyclePastelColor(0);
    const officer = officerMap.get(item.officerName);
    const st = statusDisplay(item.status);

    const row = sheet.addRow([
      cycle ? `Siklus #${cycle.cycleIndex + 1} (${cycle.label})` : item.date,
      item.date,
      formatDateIdWithDay(item.date),
      safeText(item.officerName),
      safeText(officer?.classUnit || "—"),
      st.label,
      safeText(item.notes || "—"),
      safeText(item.recordedBy || "—"),
    ]);
    stylePastelRow(row, pastel.excelArgb, pastel.excelAccentArgb);
    row.getCell(1).font = { name: "Calibri", size: 10, bold: true, color: { argb: COLORS.ink } };
    row.getCell(6).font = { name: "Calibri", size: 11, bold: true, color: { argb: st.colorArgb } };
    row.getCell(7).alignment = { wrapText: true, vertical: "middle" };
    row.commit();
  }

  sheet.commit();
}

function addIncomeSheet(
  workbook: ExcelJS.stream.xlsx.WorkbookWriter,
  input: PetugasExportInput,
  cycles: ThreeDayCycleGroup[]
) {
  const sheet = workbook.addWorksheet("Laporan Income Petugas", {
    properties: { tabColor: { argb: COLORS.amber } },
    views: [{ state: "frozen", ySplit: 4, showGridLines: false }],
  });

  sheet.columns = [
    { width: 26 }, // A: Periode Siklus
    { width: 26 }, // B: Nama Petugas
    { width: 13 }, // C: Hadir (Hari)
    { width: 12 }, // D: Total Hari
    { width: 14 }, // E: Faktor Hadir
    { width: 14 }, // F: Kinerja (%)
    { width: 18 }, // G: Modal (Rp)
    { width: 18 }, // H: Bagi Hasil (Rp)
    { width: 20 }, // I: Total Income (Rp)
    { width: 22 }, // J: Saldo Periode (Rp)
    { width: 18 }, // K: Dicatat Oleh
  ];

  sheet.mergeCells("A1:K1");
  sheet.mergeCells("A2:K2");
  sheet.getCell("A1").value = "LAPORAN PEMBAGIAN INCOME PETUGAS TEFA";
  sheet.getCell("A1").font = { name: "Calibri", size: 16, bold: true, color: { argb: COLORS.ink } };
  sheet.getRow(1).height = 28;
  sheet.getCell("A2").value = "Rumus adil rata: Modal kembali + ((Kinerja % x (Hadir / Total Hari)) / Total Bobot) x Sisa Laba";
  sheet.getCell("A2").font = { name: "Calibri", size: 11, color: { argb: COLORS.secondary } };
  sheet.getRow(2).height = 20;
  sheet.getRow(3).height = 10;

  const header = sheet.addRow([
    "Periode Siklus",
    "Nama Petugas",
    "Hadir (Hari)",
    "Total Hari",
    "Faktor Hadir",
    "Kinerja (%)",
    "Modal (Rp)",
    "Bagi Hasil (Rp)",
    "Total Income (Rp)",
    "Saldo Periode (Rp)",
    "Dicatat Oleh",
  ]);
  styleHeaderRow(header, 3);
  header.commit();

  if (input.incomePeriods.length === 0) {
    const emptyRow = sheet.addRow(["Belum ada data pembagian income petugas.", "", "", "", "", "", "", "", "", "", ""]);
    emptyRow.commit();
    sheet.commit();
    return;
  }

  let grandCapital = 0;
  let grandProfitShare = 0;
  let grandIncome = 0;

  for (const period of input.incomePeriods) {
    const matchedCycle =
      cycles.find((c) => c.cycleStart === period.periodStart && c.cycleEnd === period.periodEnd) ||
      findCycleForDate(period.periodStart, cycles);
    const pastel = matchedCycle ? matchedCycle.color : getCyclePastelColor(0);
    const periodLabel = matchedCycle
      ? `Siklus #${matchedCycle.cycleIndex + 1} (${formatCycleRangeLabel(period.periodStart, period.periodEnd)})`
      : formatCycleRangeLabel(period.periodStart, period.periodEnd);

    for (const m of period.members) {
      const factor = m.totalDays > 0 ? m.daysPresent / m.totalDays : 0;
      grandCapital += m.capitalAmount;
      grandProfitShare += m.profitShare;
      grandIncome += m.totalIncome;

      const row = sheet.addRow([
        periodLabel,
        safeText(m.officerName),
        m.daysPresent,
        m.totalDays,
        factor,
        m.performancePercent / 100,
        m.capitalAmount,
        m.profitShare,
        m.totalIncome,
        period.netBalance,
        safeText(period.recordedBy || "—"),
      ]);
      stylePastelRow(row, pastel.excelArgb, pastel.excelAccentArgb);
      row.getCell(1).font = { name: "Calibri", size: 10, bold: true, color: { argb: COLORS.ink } };
      for (const col of [3, 4, 5, 6, 7, 8, 9, 10]) {
        row.getCell(col).alignment = { horizontal: "right", vertical: "middle" };
      }
      row.getCell(5).numFmt = "0.00";
      row.getCell(6).numFmt = "0.0%";
      row.getCell(7).numFmt = RUPIAH_FORMAT;
      row.getCell(8).numFmt = RUPIAH_FORMAT;
      row.getCell(9).numFmt = RUPIAH_FORMAT;
      row.getCell(9).font = { name: "Calibri", size: 11, bold: true, color: { argb: COLORS.green } };
      row.getCell(10).numFmt = RUPIAH_FORMAT;
      row.commit();
    }
  }

  const totalRow = sheet.addRow([
    "TOTAL KESELURUHAN",
    "",
    "",
    "",
    "",
    "",
    grandCapital,
    grandProfitShare,
    grandIncome,
    "",
    "",
  ]);
  styleTotalRow(totalRow);
  for (const col of [7, 8, 9]) {
    totalRow.getCell(col).alignment = { horizontal: "right", vertical: "middle" };
    totalRow.getCell(col).numFmt = RUPIAH_FORMAT;
  }
  totalRow.commit();

  sheet.commit();
}

async function writePetugasWorkbook(
  workbook: ExcelJS.stream.xlsx.WorkbookWriter,
  input: PetugasExportInput
) {
  workbook.creator = "Untuk Dunia";
  workbook.lastModifiedBy = "Untuk Dunia";
  workbook.title = "Laporan Absensi & Income Petugas TEFA";
  workbook.created = input.createdAt;
  workbook.modified = input.createdAt;

  const cycles = buildThreeDayCycles(
    input.anchorDates ?? input.attendance.map((a) => a.date),
    input.cycleState.cycleStartDate,
    input.anchorPeriods ?? input.incomePeriods.map((p) => ({ periodStart: p.periodStart, periodEnd: p.periodEnd }))
  );

  addSummaryAndCycleSheet(workbook, input, cycles);
  if (input.includeAttendanceDetail) {
    addAttendanceSheet(workbook, input, cycles);
  }
  if (input.includeIncomeSheet) {
    addIncomeSheet(workbook, input, cycles);
  }

  await workbook.commit();
}

export function createPetugasXlsxStream(input: PetugasExportInput) {
  const output = new PassThrough();
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: output,
    useStyles: true,
  });
  const completion = writePetugasWorkbook(workbook, input);
  void completion.catch((error: unknown) => {
    output.destroy(error instanceof Error ? error : new Error("Gagal menyusun file Excel Petugas."));
  });
  return {
    stream: Readable.toWeb(output) as ReadableStream<Uint8Array>,
    completion,
  };
}
