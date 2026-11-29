"use client";

import { useEffect, useState } from "react";
import {
  Clock,
  Phone,
  RefreshCw,
  Save,
  Shield,
  ShieldCheck,
  UserCheck,
  UserCog,
  CheckCircle2,
  AlertCircle,
  Building2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

export interface AdminSettingsAccountProps {
  currentUser: {
    id?: number;
    username: string;
    role: "superadmin" | "admin_tefa";
    className?: string;
    permissions: string[];
  } | null;
}

export function AdminSettingsAccountView({ currentUser }: AdminSettingsAccountProps) {
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [initialPhone, setInitialPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    void loadWhatsAppPhone();
  }, []);

  async function loadWhatsAppPhone() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/whatsapp-cs");
      if (res.ok) {
        const data = await res.json();
        if (data.phone) {
          setWhatsappPhone(data.phone);
          setInitialPhone(data.phone);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function handleSavePhone(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    const clean = whatsappPhone.replace(/\D/g, "");
    if (!clean || clean.length < 9 || clean.length > 16) {
      setNotice({
        type: "error",
        message: "Nomor WhatsApp tidak valid. Masukkan 9 - 16 digit angka (contoh: 08123456789 atau 628123456789).",
      });
      setSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/v1/auth/whatsapp-cs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: whatsappPhone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan nomor WhatsApp.");
      }
      setInitialPhone(data.phone || whatsappPhone);
      setNotice({
        type: "success",
        message: "Nomor WhatsApp CS shift aktif berhasil disimpan dan siap melayani pelanggan hingga pukul 14:00 WIB.",
      });
    } catch (err) {
      setNotice({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal menyimpan nomor WhatsApp.",
      });
    } finally {
      setSaving(false);
    }
  }

  const isSuperadmin = currentUser?.role === "superadmin";

  return (
    <div className="admin-settings-container" style={{ display: "flex", flexDirection: "column", gap: "1.75rem", maxWidth: "960px" }}>
      {/* 1. INFORMASI IDENTITAS & STATUS AKUN */}
      <section
        style={{
          background: "var(--card-bg, #ffffff)",
          border: "1px solid var(--border-color, #e2e8f0)",
          borderRadius: "0.875rem",
          padding: "1.5rem",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              background: isSuperadmin ? "linear-gradient(135deg, #2563eb, #1d4ed8)" : "linear-gradient(135deg, #059669, #047857)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
            }}
          >
            <UserCog size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0, color: "var(--foreground, #0f172a)" }}>
              Profil & Status Akun
            </h2>
            <p style={{ color: "var(--muted-foreground, #64748b)", fontSize: "0.875rem", margin: "0.25rem 0 0" }}>
              Identitas petugas TEFA yang sedang bertugas aktif pada shift saat ini.
            </p>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
          {/* USERNAME */}
          <div
            style={{
              padding: "1rem",
              background: "var(--muted-bg, #f8fafc)",
              borderRadius: "0.625rem",
              border: "1px solid var(--border-color, #e2e8f0)",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground, #64748b)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
              Username
            </span>
            <div style={{ fontSize: "1.125rem", fontWeight: 700, marginTop: "0.35rem", color: "var(--foreground, #0f172a)" }}>
              {currentUser?.username || "admin"}
            </div>
          </div>

          {/* HAK AKSES */}
          <div
            style={{
              padding: "1rem",
              background: "var(--muted-bg, #f8fafc)",
              borderRadius: "0.625rem",
              border: "1px solid var(--border-color, #e2e8f0)",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground, #64748b)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
              Hak Akses / Peran
            </span>
            <div style={{ marginTop: "0.4rem" }}>
              <Badge
                variant={isSuperadmin ? "default" : "secondary"}
                style={{
                  padding: "0.35rem 0.65rem",
                  fontSize: "0.8125rem",
                  fontWeight: 600,
                  backgroundColor: isSuperadmin ? "#2563eb" : "#f1f5f9",
                  color: isSuperadmin ? "#ffffff" : "#0f172a",
                }}
              >
                <Shield size={13} style={{ marginRight: "0.35rem" }} />
                {isSuperadmin ? "Superadmin (Akses Penuh)" : "Admin TEFA (Petugas)"}
              </Badge>
            </div>
          </div>

          {/* KELAS / UNIT */}
          <div
            style={{
              padding: "1rem",
              background: "var(--muted-bg, #f8fafc)",
              borderRadius: "0.625rem",
              border: "1px solid var(--border-color, #e2e8f0)",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground, #64748b)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
              Kelas / Unit TEFA
            </span>
            <div style={{ fontSize: "0.9375rem", fontWeight: 600, marginTop: "0.35rem", color: "var(--foreground, #0f172a)", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <Building2 size={15} style={{ color: "var(--muted-foreground, #64748b)", flexShrink: 0 }} />
              <span>{currentUser?.className || (isSuperadmin ? "Unit Manajemen TEFA Pusat" : "TEFA Rekayasa Perangkat Lunak & Jaringan")}</span>
            </div>
          </div>

          {/* STATUS AKUN */}
          <div
            style={{
              padding: "1rem",
              background: "var(--muted-bg, #f8fafc)",
              borderRadius: "0.625rem",
              border: "1px solid var(--border-color, #e2e8f0)",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground, #64748b)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
              Status Akun
            </span>
            <div style={{ marginTop: "0.4rem" }}>
              <Badge
                variant="outline"
                style={{
                  borderColor: "#10b981",
                  color: "#047857",
                  backgroundColor: "rgba(16, 185, 129, 0.1)",
                  padding: "0.35rem 0.65rem",
                  fontSize: "0.8125rem",
                  fontWeight: 600,
                }}
              >
                <ShieldCheck size={13} style={{ marginRight: "0.35rem" }} />
                Aktif & Terverifikasi
              </Badge>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FORMULIR NOMOR WHATSAPP CS SHIFT AKTIF (UI/UX FORM JELAS & PROMINENT) */}
      <section
        style={{
          background: "var(--card-bg, #ffffff)",
          border: "1px solid var(--border-color, #e2e8f0)",
          borderRadius: "0.875rem",
          padding: "1.75rem",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", marginBottom: "0.5rem" }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: "0.5rem",
              background: "#dcfce7",
              color: "#16a34a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Phone size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: "1.125rem", fontWeight: 700, margin: 0, color: "var(--foreground, #0f172a)" }}>
              Nomor WhatsApp CS Petugas (Shift Aktif)
            </h3>
            <p style={{ color: "var(--muted-foreground, #64748b)", fontSize: "0.875rem", margin: "0.2rem 0 0" }}>
              Nomor ini digunakan sistem untuk menghubungkan pelanggan ke WhatsApp admin saat konfirmasi booking dan pemesanan katalog.
            </p>
          </div>
        </div>

        {notice && (
          <div
            style={{
              padding: "0.875rem 1rem",
              borderRadius: "0.5rem",
              backgroundColor: notice.type === "success" ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
              border: `1px solid ${notice.type === "success" ? "#10b981" : "#ef4444"}`,
              color: notice.type === "success" ? "#047857" : "#b91c1c",
              fontSize: "0.875rem",
              margin: "1rem 0",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            {notice.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{notice.message}</span>
          </div>
        )}

        {/* CONTAINER FORM YANG TEGAS & JELAS */}
        <form
          onSubmit={handleSavePhone}
          style={{
            marginTop: "1.25rem",
            background: "var(--muted-bg, #f8fafc)",
            border: "1.5px solid var(--border-color, #cbd5e1)",
            borderRadius: "0.75rem",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <div>
            <label
              htmlFor="cs-phone-input"
              style={{
                display: "block",
                fontSize: "0.875rem",
                fontWeight: 600,
                marginBottom: "0.5rem",
                color: "var(--foreground, #0f172a)",
              }}
            >
              Nomor Telepon / WhatsApp Petugas Shift
            </label>

            {/* Input Group dengan Prefix +62 & Border Nyata */}
            <div
              style={{
                display: "flex",
                alignItems: "stretch",
                border: "2px solid #94a3b8",
                borderRadius: "0.5rem",
                background: "#ffffff",
                overflow: "hidden",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.08)",
                maxWidth: "520px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0 0.85rem",
                  background: "#f1f5f9",
                  borderRight: "1.5px solid #cbd5e1",
                  color: "#334155",
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  userSelect: "none",
                }}
              >
                <Phone size={15} style={{ color: "#16a34a" }} />
                <span>WA</span>
              </div>
              <input
                id="cs-phone-input"
                type="tel"
                required
                maxLength={20}
                placeholder="Contoh: 081234567890 atau 6281234567890"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                style={{
                  flex: 1,
                  height: "44px",
                  padding: "0 1rem",
                  border: "none",
                  outline: "none",
                  fontSize: "1rem",
                  fontWeight: 600,
                  color: "#0f172a",
                  background: "transparent",
                }}
              />
            </div>

            <small
              style={{
                display: "block",
                fontSize: "0.8125rem",
                color: "var(--muted-foreground, #64748b)",
                marginTop: "0.5rem",
              }}
            >
              Jika saat login salah mengetikkan nomor telepon, ubah nomor di atas lalu klik tombol simpan di bawah ini.
            </small>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", paddingTop: "0.5rem" }}>
            <Button
              type="submit"
              variant="default"
              size="default"
              disabled={saving || loading}
              style={{
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.5rem 1.25rem",
              }}
            >
              {saving ? <RefreshCw size={16} className="spin" /> : <Save size={16} />}
              <span>Simpan Nomor WhatsApp CS</span>
            </Button>

            {initialPhone && (
              <div style={{ fontSize: "0.8125rem", color: "#047857", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <CheckCircle2 size={15} />
                <span>Nomor aktif saat ini: <strong>{initialPhone}</strong></span>
              </div>
            )}
          </div>
        </form>

        {/* 3. KOTAK INFORMASI ATURAN ROTASI SHIFT JAM 14:00 WIB */}
        <div
          style={{
            marginTop: "1.5rem",
            padding: "1rem 1.25rem",
            borderRadius: "0.625rem",
            background: "rgba(59, 130, 246, 0.08)",
            border: "1.5px solid rgba(59, 130, 246, 0.25)",
            display: "flex",
            gap: "0.875rem",
            alignItems: "flex-start",
          }}
        >
          <Clock size={22} style={{ color: "#2563eb", flexShrink: 0, marginTop: "2px" }} />
          <div style={{ fontSize: "0.875rem", lineHeight: 1.55, color: "var(--foreground, #0f172a)" }}>
            <strong style={{ color: "#1d4ed8", display: "block", marginBottom: "0.25rem" }}>
              Aturan Pergantian Shift (Pukul 14:00 WIB):
            </strong>
            <p style={{ margin: 0, color: "var(--muted-foreground, #475569)" }}>
              Sesi web Anda akan <strong>logout secara otomatis</strong> setiap pukul <strong>14:00 WIB</strong>, dan nomor WhatsApp admin CS aktif akan
              <strong> otomatis ter-reset</strong>. Aturan ini memastikan nomor telepon selalu berganti sesuai dengan siswa/petugas TEFA yang bertugas pada shift berikutnya.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
