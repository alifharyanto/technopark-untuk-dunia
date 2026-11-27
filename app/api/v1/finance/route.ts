import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { createFinanceTransaction, listFinanceTransactions, updateFinanceTransaction } from "@/lib/db";
import { deleteFinanceAttachment, isFinanceAttachment, saveFinanceAttachment } from "@/lib/finance-attachment";
import type { FinanceTransaction } from "@/lib/data";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();
  try {
    return NextResponse.json(await listFinanceTransactions());
  } catch (error) {
    console.error("Buku kas admin gagal dimuat.", error);
    return NextResponse.json({ error: "Data keuangan gagal dimuat dari database." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Form transaksi tidak valid." }, { status: 400 });
  }

  const type = form.get("type");
  const amountValue = form.get("amount");
  const descriptionValue = form.get("description");
  const attachmentValue = form.get("attachment");
  const attachmentFile = isFinanceAttachment(attachmentValue) ? attachmentValue : null;
  const emptyAttachment = attachmentValue === null
    || (typeof File !== "undefined" && attachmentValue instanceof File && attachmentValue.size === 0);

  if (
    (type !== "income" && type !== "expense")
    || typeof amountValue !== "string"
    || !/^\d{1,16}$/.test(amountValue)
    || !Number.isSafeInteger(Number(amountValue))
    || Number(amountValue) <= 0
    || typeof descriptionValue !== "string"
    || descriptionValue.trim().length === 0
    || descriptionValue.trim().length > 500
    || (!emptyAttachment && !attachmentFile)
  ) {
    return NextResponse.json({ error: "Lengkapi jenis, nominal, dan keterangan transaksi dengan benar." }, { status: 400 });
  }

  let attachment: string | null = null;
  try {
    if (attachmentFile) attachment = await saveFinanceAttachment(attachmentFile);
    const transaction: Pick<FinanceTransaction, "type" | "amount" | "description" | "attachment"> = {
      type,
      amount: Number(amountValue),
      description: descriptionValue.trim(),
      attachment,
    };
    return NextResponse.json(await createFinanceTransaction(transaction), { status: 201 });
  } catch (error) {
    if (attachment) {
      await deleteFinanceAttachment(attachment).catch((cleanupError: unknown) => {
        console.error("Lampiran transaksi gagal dibersihkan setelah penyimpanan gagal.", cleanupError);
      });
    }
    if (error instanceof Error && (error.message.startsWith("Lampiran") || error.message.startsWith("Isi lampiran"))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Transaksi keuangan gagal disimpan.", error);
    return NextResponse.json({ error: "Transaksi gagal disimpan. Periksa koneksi database lokal." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Form transaksi tidak valid." }, { status: 400 });
  }

  const idValue = form.get("id");
  const id = Number(idValue);
  const type = form.get("type");
  const amountValue = form.get("amount");
  const descriptionValue = form.get("description");
  const attachmentValue = form.get("attachment");
  const removeAttachment = form.get("removeAttachment") === "true";

  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: "ID transaksi tidak valid." }, { status: 400 });
  }

  const attachmentFile = isFinanceAttachment(attachmentValue) ? attachmentValue : null;
  const emptyAttachment = attachmentValue === null
    || (typeof File !== "undefined" && attachmentValue instanceof File && attachmentValue.size === 0);

  if (
    (type !== "income" && type !== "expense")
    || typeof amountValue !== "string"
    || !/^\d{1,16}$/.test(amountValue)
    || !Number.isSafeInteger(Number(amountValue))
    || Number(amountValue) <= 0
    || typeof descriptionValue !== "string"
    || descriptionValue.trim().length === 0
    || descriptionValue.trim().length > 500
    || (!emptyAttachment && !attachmentFile)
  ) {
    return NextResponse.json({ error: "Lengkapi jenis, nominal, dan keterangan transaksi dengan benar." }, { status: 400 });
  }

  let newAttachment: string | null | undefined = undefined;
  try {
    if (removeAttachment) {
      newAttachment = null;
    } else if (attachmentFile) {
      newAttachment = await saveFinanceAttachment(attachmentFile);
    }

    const updated = await updateFinanceTransaction(id, {
      type,
      amount: Number(amountValue),
      description: descriptionValue.trim(),
      attachment: newAttachment,
    });
    if (!updated) {
      if (newAttachment) await deleteFinanceAttachment(newAttachment).catch(() => {});
      return NextResponse.json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (newAttachment) {
      await deleteFinanceAttachment(newAttachment).catch((cleanupError: unknown) => {
        console.error("Lampiran transaksi gagal dibersihkan setelah edit gagal.", cleanupError);
      });
    }
    if (error instanceof Error && (error.message.startsWith("Lampiran") || error.message.startsWith("Isi lampiran"))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Transaksi keuangan gagal diperbarui.", error);
    return NextResponse.json({ error: "Transaksi gagal diperbarui. Periksa koneksi database lokal." }, { status: 500 });
  }
}
