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
