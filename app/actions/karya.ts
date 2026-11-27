"use server";

import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "@/lib/admin-auth";
import { runKaryaAction } from "@/lib/karya-authorization";
import { deleteKarya, listAdminKarya, reorderKarya, saveKarya } from "@/lib/db";
import type { KaryaItem } from "@/lib/data";
import { deleteKaryaImage } from "@/lib/karya-image";

type KaryaInput = {
  id?: string;
  title: string;
  summary: string;
  content: string;
  coverImage: string | null;
  category: string;
  creatorName: string;
  creatorTeam: string;
  creatorClass: string;
  creatorUnit: string;
  creatorBatch: string;
  projectDate: string | null;
  status: KaryaItem["status"];
};

async function withKaryaAdmin<T>(action: () => Promise<T>) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return runKaryaAction(token, verifyAdminSession, action);
}

function readKaryaInput(value: unknown): KaryaInput {
  if (!value || typeof value !== "object") throw new Error("Data karya tidak valid.");
  const input = value as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const summary = typeof input.summary === "string" ? input.summary.trim() : "";
  const content = typeof input.content === "string" ? input.content.trim() : "";
  const category = typeof input.category === "string" ? input.category.trim() : "";
  const creatorName = typeof input.creatorName === "string" ? input.creatorName.trim() : "";
  const creatorTeam = typeof input.creatorTeam === "string" ? input.creatorTeam.trim() : "";
  const creatorClass = typeof input.creatorClass === "string" ? input.creatorClass.trim() : "";
  const creatorUnit = typeof input.creatorUnit === "string" ? input.creatorUnit.trim() : "";
  const creatorBatch = typeof input.creatorBatch === "string" ? input.creatorBatch.trim() : "";
  const coverImage = input.coverImage === null || typeof input.coverImage === "string" ? input.coverImage : undefined;
  const projectDate = input.projectDate === null || typeof input.projectDate === "string" ? input.projectDate : undefined;
  const status = input.status;
  const id = input.id;

  if (title.length < 3 || title.length > 160) throw new Error("Judul karya harus terdiri dari 3–160 karakter.");
  if (summary.length < 10 || summary.length > 320) throw new Error("Ringkasan karya harus terdiri dari 10–320 karakter.");
  if (content.length < 20 || content.length > 20000) throw new Error("Konten karya harus terdiri dari 20–20.000 karakter.");
  if (!category || category.length > 80) throw new Error("Kategori karya wajib diisi (maksimal 80 karakter).");
  if (creatorName.length > 120) throw new Error("Nama pembuat karya maksimal 120 karakter.");
  if (creatorTeam.length > 120) throw new Error("Nama tim pembuat karya maksimal 120 karakter.");
  if (creatorClass.length > 60) throw new Error("Kelas pembuat karya maksimal 60 karakter.");
  if (creatorUnit.length > 100) throw new Error("Unit pembuat karya maksimal 100 karakter.");
  if (creatorBatch.length > 40) throw new Error("Angkatan pembuat karya maksimal 40 karakter.");
  if (coverImage === undefined || (coverImage !== null && !/^\/uploads\/karya\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(coverImage))) {
    throw new Error("Pilih gambar cover karya yang valid.");
  }
  if (projectDate === undefined || (projectDate !== null && !isValidProjectDate(projectDate))) {
    throw new Error("Tanggal proyek tidak valid.");
  }
  if (status !== "draft" && status !== "published") throw new Error("Status karya tidak valid.");
  if (id !== undefined && (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))) {
    throw new Error("ID karya tidak valid.");
  }

  return {
    ...(typeof id === "string" ? { id } : {}),
    title,
    summary,
    content,
    coverImage,
    category,
    creatorName,
    creatorTeam,
    creatorClass,
    creatorUnit,
    creatorBatch,
    projectDate,
    status,
  };
}

function isValidProjectDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function invalidateKaryaPages() {
  revalidateTag("karya", "max");
  revalidatePath("/karya");
  revalidatePath("/sitemap.xml");
}

export async function listAdminKaryaAction() {
  return withKaryaAdmin(listAdminKarya);
}

export async function saveKaryaAction(value: unknown) {
  return withKaryaAdmin(async () => {
    const input = readKaryaInput(value);
    const { item, previousCoverImage } = await saveKarya(input);
    if (previousCoverImage && previousCoverImage !== item.coverImage) {
      await deleteKaryaImage(previousCoverImage).catch((error: unknown) => {
        console.error("Gambar cover lama karya gagal dihapus setelah penggantian.", error);
      });
    }
    invalidateKaryaPages();
    return item;
  });
}

export async function deleteKaryaAction(id: string) {
  return withKaryaAdmin(async () => {
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("ID karya tidak valid.");
    const deleted = await deleteKarya(id);
    if (!deleted) throw new Error("Karya yang akan dihapus tidak ditemukan.");
    if (deleted.coverImage) {
      await deleteKaryaImage(deleted.coverImage).catch((error: unknown) => {
        console.error("Gambar cover karya gagal dihapus setelah karya dihapus.", error);
      });
    }
    invalidateKaryaPages();
    return { success: true };
  });
}

export async function reorderKaryaAction(ids: string[]) {
  return withKaryaAdmin(async () => {
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))) {
      throw new Error("Urutan karya tidak valid.");
    }
    await reorderKarya(ids);
    invalidateKaryaPages();
    return { success: true };
  });
}
