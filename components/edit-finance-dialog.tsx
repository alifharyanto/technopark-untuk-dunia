"use client";

import { type FormEvent, useState } from "react";
import { AlertCircle, Paperclip, Pencil, Trash2 } from "lucide-react";
import { editFinanceTransaction } from "@/lib/api";
import type { FinanceTransaction } from "@/lib/data";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export interface EditableFinanceTransaction {
  id: number | string;
  type: "income" | "expense";
  amount: number | string;
  description: string;
  attachment: string | null;
}

interface EditFinanceDialogProps {
  transaction: EditableFinanceTransaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (updated: FinanceTransaction) => void;
}

export function EditFinanceDialog({
  transaction,
  open,
  onOpenChange,
  onSuccess,
}: EditFinanceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="admin-edit-finance-dialog">
        {transaction && (
          <EditFinanceForm
            key={String(transaction.id)}
            transaction={transaction}
            onCancel={() => onOpenChange(false)}
            onSuccess={onSuccess}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditFinanceForm({
  transaction,
  onCancel,
  onSuccess,
  onClose,
}: {
  transaction: EditableFinanceTransaction;
  onCancel: () => void;
  onSuccess: (updated: FinanceTransaction) => void;
  onClose: () => void;
}) {
  const [type, setType] = useState<"income" | "expense">(transaction.type);
  const [amount, setAmount] = useState(String(transaction.amount));
  const [description, setDescription] = useState(transaction.description);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const rawId = String(transaction.id).replace(/^ID-/, "");
  const numericId = Number(rawId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!Number.isSafeInteger(numericId) || numericId <= 0) {
      setError("ID transaksi tidak valid.");
      return;
    }

    const cleanAmount = amount.trim();
    const numAmount = Number(cleanAmount);
    if (!/^\d{1,16}$/.test(cleanAmount) || !Number.isSafeInteger(numAmount) || numAmount <= 0) {
      setError("Nominal harus berupa angka bulat positif lebih dari 0.");
      return;
    }

    const cleanDesc = description.trim();
    if (!cleanDesc) {
      setError("Keterangan transaksi wajib diisi.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const form = event.currentTarget;
      const formData = new FormData(form);
      formData.set("id", String(numericId));
      formData.set("type", type);
      formData.set("amount", cleanAmount);
      formData.set("description", cleanDesc);
      if (removeAttachment) {
        formData.set("removeAttachment", "true");
      }

      const updated = await editFinanceTransaction(formData);
      onSuccess(updated);
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gagal memperbarui transaksi keuangan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Pencil size={18} /> Edit Transaksi Keuangan
        </DialogTitle>
        <DialogDescription>
          Perbarui data transaksi ID-{rawId} (pemasukan/pengeluaran, nominal, keterangan, dan bukti lampiran).
        </DialogDescription>
      </DialogHeader>

      {error && (
        <Alert variant="destructive" className="my-2">
          <AlertCircle size={15} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="finance-field">
          <Label id="edit-finance-type-label">Jenis Transaksi</Label>
          <Select value={type} onValueChange={(val) => setType(val as "income" | "expense")}>
            <SelectTrigger aria-labelledby="edit-finance-type-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="income">Pemasukan</SelectItem>
              <SelectItem value="expense">Pengeluaran</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Label className="finance-field block">
          <span>Nominal (Rp) <b>*</b></span>
          <Input
            name="amount"
            type="number"
            min="1"
            step="1"
            max="9007199254740991"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Contoh: 150000"
            required
          />
        </Label>

        <Label className="finance-field block">
          <span>Keterangan <b>*</b></span>
          <Textarea
            name="description"
            rows={3}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Keterangan transaksi"
            required
          />
        </Label>

        <div className="finance-field space-y-2">
          <Label>Bukti Lampiran</Label>
          {transaction.attachment && !removeAttachment ? (
            <div className="flex items-center justify-between p-2 rounded border bg-slate-50 text-xs">
              <div className="flex items-center gap-1.5 truncate">
                <Paperclip size={14} className="text-muted-foreground flex-shrink-0" />
                <span className="truncate">Bukti saat ini: {transaction.attachment}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs h-7 px-2"
                onClick={() => setRemoveAttachment(true)}
              >
                <Trash2 size={13} /> Hapus bukti
              </Button>
            </div>
          ) : null}

          {removeAttachment && (
            <p className="text-xs text-amber-600">
              Bukti saat ini akan dihapus. Anda dapat mengunggah bukti baru di bawah atau biarkan kosong.
            </p>
          )}

          <Input
            name="attachment"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
          />
          <small className="text-muted-foreground block text-[11px]">
            Format JPG, PNG, WebP, atau PDF maks. 5 MB. Biarkan kosong jika tidak ingin mengubah bukti.
          </small>
        </div>

        <DialogFooter className="pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Batal
          </Button>
          <Button className="button button-dark" type="submit" disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
