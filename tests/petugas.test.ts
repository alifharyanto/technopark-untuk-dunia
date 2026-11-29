import assert from "node:assert/strict";
import test from "node:test";
import {
  addDaysYmd,
  buildThreeDayCycles,
  calculateIncomeDistribution,
  getCyclePastelColor,
  getThreeDayWindow,
} from "../lib/tefa-petugas";

test("getThreeDayWindow menghasilkan tepat 3 hari berurutan", () => {
  assert.deepEqual(getThreeDayWindow("2026-04-26"), [
    "2026-04-26",
    "2026-04-27",
    "2026-04-28",
  ]);
  assert.equal(addDaysYmd("2026-04-28", 1), "2026-04-29");
});

test("buildThreeDayCycles mengelompokkan tanggal ke blok 3 hari berdasarkan tanggal kalender", () => {
  const cycles = buildThreeDayCycles(
    ["2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30"],
    "2026-11-28",
    [{ periodStart: "2026-11-26", periodEnd: "2026-11-26" }]
  );
  assert.equal(cycles.length, 2);
  assert.equal(cycles[0].cycleStart, "2026-11-25");
  assert.equal(cycles[0].cycleEnd, "2026-11-27");
  assert.equal(cycles[1].cycleStart, "2026-11-28");
  assert.equal(cycles[1].cycleEnd, "2026-11-30");
  assert.deepEqual(cycles[0].dates, ["2026-11-26", "2026-11-27"]);
  assert.deepEqual(cycles[1].dates, ["2026-11-28", "2026-11-29", "2026-11-30"]);
  assert.notEqual(cycles[0].color.bgHex, cycles[1].color.bgHex);
  assert.equal(getCyclePastelColor(0).excelArgb, cycles[0].color.excelArgb);
});

test("siklus kalender berpindah ke 1-3 pada bulan berikutnya", () => {
  const cycles = buildThreeDayCycles(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03"]);
  assert.equal(cycles[0].cycleStart, "2026-11-28");
  assert.equal(cycles[0].cycleEnd, "2026-11-30");
  assert.equal(cycles[1].cycleStart, "2026-12-01");
  assert.equal(cycles[1].cycleEnd, "2026-12-03");
});

test("calculateIncomeDistribution membagi laba adil berdasarkan kinerja dan kehadiran tanpa selisih pembulatan", () => {
  const result = calculateIncomeDistribution(200000, 3, [
    { officerName: "Alif", daysPresent: 3, performancePercent: 80, capitalAmount: 0 },
    { officerName: "Budi", daysPresent: 3, performancePercent: 100, capitalAmount: 0 },
    { officerName: "Citra", daysPresent: 2, performancePercent: 90, capitalAmount: 20000 },
  ]);

  assert.equal(result.isDeficit, false);
  assert.equal(result.totalCapital, 20000);
  assert.equal(result.remainingProfit, 180000);
  assert.equal(result.totalDistributed, 200000);

  const sumTotals = result.members.reduce((acc, m) => acc + m.totalIncome, 0);
  assert.equal(sumTotals, 200000);

  const budi = result.members.find((m) => m.officerName === "Budi");
  const alif = result.members.find((m) => m.officerName === "Alif");
  const citra = result.members.find((m) => m.officerName === "Citra");
  assert.ok(budi && alif && citra);
  assert.ok(budi.profitShare > alif.profitShare);
  assert.ok(alif.profitShare > citra.profitShare);
  assert.equal(citra.totalIncome, citra.capitalAmount + citra.profitShare);
});

test("calculateIncomeDistribution menangani kondisi defisit modal secara proporsional", () => {
  const result = calculateIncomeDistribution(100000, 3, [
    { officerName: "A", daysPresent: 3, performancePercent: 100, capitalAmount: 100000 },
    { officerName: "B", daysPresent: 3, performancePercent: 100, capitalAmount: 100000 },
  ]);

  assert.equal(result.isDeficit, true);
  assert.equal(result.totalDistributed, 100000);
  assert.equal(result.members[0].totalIncome, 50000);
  assert.equal(result.members[1].totalIncome, 50000);
});
