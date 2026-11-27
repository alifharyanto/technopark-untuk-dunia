"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

export default function AdminLoginPage() {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.get("username"),
          password: formData.get("password"),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Login gagal.");
      const requestedPath = new URLSearchParams(window.location.search).get("next") ?? "/admin";
      const safePath = requestedPath.startsWith("/admin") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/admin";
      window.location.assign(safePath);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Login gagal diproses.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="main-content" className="admin-login-page">
      <Card className="admin-login-card">
        <Link className="brand admin-login-brand" href="/"><Image src="/assets/logo/untuk-dunia.png" alt="Untuk Dunia" width={132} height={54} priority /></Link>
        <h1>Login administrator</h1>
        <form onSubmit={submit}>
          <Label className="admin-field"><span>Username</span><Input name="username" autoComplete="username" required maxLength={100} /></Label>
          <Label className="admin-field"><span>Password</span><Input name="password" type="password" autoComplete="current-password" required /></Label>
          {error && <Alert variant="destructive" className="login-error"><AlertDescription>{error}</AlertDescription></Alert>}
          <Button className="button button-blue" type="submit" disabled={submitting}><LockKeyhole size={15} />{submitting ? "Memverifikasi..." : "Masuk ke dashboard"}</Button>
        </form>
      </Card>
    </main>
  );
}
