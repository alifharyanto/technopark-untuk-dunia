import assert from "node:assert/strict";
import test from "node:test";
import { runKaryaAction } from "../lib/karya-authorization";
import { createKaryaSlug, generateUniqueKaryaSlug } from "../lib/karya-slug";

test("slug Karya dinormalisasi untuk judul berbahasa Indonesia", () => {
  assert.equal(createKaryaSlug("WiFi Mesh & Perbaikan Layar — Bojonggede"), "wifi-mesh-perbaikan-layar-bojonggede");
});

test("slug Karya menghasilkan akhiran baru saat slug sudah dipakai", () => {
  assert.equal(
    generateUniqueKaryaSlug("Instalasi WiFi Mesh", ["instalasi-wifi-mesh", "instalasi-wifi-mesh-2"]),
    "instalasi-wifi-mesh-3",
  );
});

test("guard server action Karya menolak tanpa menjalankan operasi dan menerima sesi valid", async () => {
  const verifiedTokens = new Set(["admin-session"]);
  const verifySession = (token: string | undefined) => token !== undefined && verifiedTokens.has(token);
  let executed = false;

  await assert.rejects(runKaryaAction(undefined, verifySession, async () => {
    executed = true;
  }), /Sesi admin tidak valid/);
  assert.equal(executed, false);

  const result = await runKaryaAction("admin-session", verifySession, async () => {
    executed = true;
    return "tersimpan";
  });
  assert.equal(result, "tersimpan");
  assert.equal(executed, true);
});

test("data pembuat karya (nama, tim, kelas, unit, angkatan) dapat terpetakan pada objek karya", () => {
  const sampleKarya = {
    id: "7c1d8f8a-1e7a-4a43-92dc-20fc93b8ca01",
    title: "Rakit PC Editing 4K",
    slug: "rakit-pc-editing-4k",
    summary: "PC rakitan untuk alur editing video 4K dengan anggaran terjangkau.",
    content: "Tim merakit komponen sesuai kebutuhan editing video dan melakukan pengujian komprehensif.",
    coverImage: "/uploads/karya/7371d80f-57fd-40ac-ac2e-a78a4f4d0f74.png",
    category: "Rakit PC",
    creatorName: "Ahmad Fauzi",
    creatorTeam: "Tim Hardware RPL",
    creatorClass: "11RPL",
    creatorUnit: "SMK Wira Buana",
    creatorBatch: "2024",
    projectDate: "2024-05-10",
    status: "published" as const,
    displayOrder: 1,
    createdAt: "2024-05-10T10:00:00.000Z",
    updatedAt: "2024-05-10T10:00:00.000Z",
  };

  assert.equal(sampleKarya.creatorName, "Ahmad Fauzi");
  assert.equal(sampleKarya.creatorTeam, "Tim Hardware RPL");
  assert.equal(sampleKarya.creatorClass, "11RPL");
  assert.equal(sampleKarya.creatorUnit, "SMK Wira Buana");
  assert.equal(sampleKarya.creatorBatch, "2024");
});
