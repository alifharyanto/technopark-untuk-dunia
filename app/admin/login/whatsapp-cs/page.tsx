"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { MessageSquare, ArrowRight, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

export default function AdminWhatsAppCsPage() {
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then(async (res) => {
        if (!res.ok) {
          window.location.assign("/admin/login");
          return null;
        }
        return res.json();
      })
      .then((data: { user?: { username?: string; whatsappPhone?: string } } | null) => {
        if (data?.user?.username) {
          setUsername(data.user.username);
        }
        if (data?.user?.whatsappPhone) {
          setPhone(data.user.whatsappPhone);
        }
      })
      .catch(() => {
        window.location.assign("/admin/login");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const cleanPhone = phone.trim().replace(/[^0-9]/g, "");
    if (!cleanPhone || cleanPhone.length < 9) {
      setError("Silakan masukkan nomor WhatsApp yang valid (minimal 9 digit).");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/v1/auth/whatsapp-cs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Gagal menyimpan nomor WhatsApp.");
      }

      window.location.assign("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan sistem.");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main id="main-content" className="admin-login-page">
        <Card className="admin-login-card" style={{ textAlign: "center", padding: "2.5rem" }}>
          <p style={{ color: "#64748b" }}>Memeriksa sesi login...</p>
        </Card>
      </main>
    );
  }

  return (
    <main id="main-content" className="admin-login-page">
      <Card className="admin-login-card" style={{ maxWidth: "440px" }}>
        <Link className="brand admin-login-brand" href="/">
          <Image src="/assets/logo/untuk-dunia.png" alt="Untuk Dunia" width={132} height={54} priority />
        </Link>

        <div style={{ textAlign: "center", marginBottom: "1.25rem" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              background: "#dcfce7",
              color: "#16a34a",
              marginBottom: "0.75rem",
            }}
          >
            <MessageSquare size={24} />
          </div>
          <h1 style={{ fontSize: "1.35rem", fontWeight: 700, margin: "0 0 0.5rem" }}>
            Selamat datang, {username || "Petugas"}!
          </h1>
          <p style={{ fontSize: "0.875rem", color: "#64748b", margin: 0, lineHeight: 1.5 }}>
            Silakan isi nomor WhatsApp agar dapat melayani customer dengan cepat.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <Label className="admin-field">
            <span style={{ fontWeight: 600 }}>Nomor WhatsApp CS</span>
            <Input
              name="phone"
              type="tel"
              autoFocus
              required
              maxLength={25}
              placeholder="Contoh: 081234567890"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              style={{ fontSize: "1rem", padding: "0.6rem 0.75rem" }}
            />
            <small style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "4px", display: "block" }}>
              Nomor ini akan menerima pesan notifikasi order & booking dari pelanggan. Tekan Enter setelah mengisi.
            </small>
          </Label>

          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "8px",
              padding: "0.6rem 0.75rem",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              fontSize: "0.75rem",
              color: "#475569",
            }}
          >
            <ShieldCheck size={16} style={{ color: "#2563eb", flexShrink: 0, marginTop: "2px" }} />
            <span>
              Nomor CS otomatis di-reset setiap pukul 14:00 WIB untuk pergantian shift petugas TEFA.
            </span>
          </div>

          {error && (
            <Alert variant="destructive" className="login-error">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button className="button button-blue" type="submit" disabled={submitting}>
            {submitting ? "Menyimpan..." : "Lanjutkan ke Dashboard"} <ArrowRight size={16} style={{ marginLeft: "4px" }} />
          </Button>
        </form>
      </Card>
    </main>
  );
}
