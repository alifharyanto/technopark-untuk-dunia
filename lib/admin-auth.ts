import "server-only";

import {
  createHash,
  createHmac,
  pbkdf2Sync,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminUserByUsername } from "@/lib/db";

export const ADMIN_SESSION_COOKIE = "untuk_dunia_admin";
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

export const ADMIN_PERMISSIONS = [
  { id: "dashboard", label: "Dashboard", description: "Melihat ringkasan statistik dan aktivitas." },
  { id: "printing", label: "Antrean Printing", description: "Mengelola pesanan cetak dan cetak berkas ke printer." },
  { id: "bookings", label: "Booking Service", description: "Mengelola permintaan servis laptop/komputer." },
  { id: "orders", label: "Pesanan Katalog", description: "Mengelola pemesanan barang/produk." },
  { id: "booking-reports", label: "Laporan Booking", description: "Melihat dan mengekspor laporan servis." },
  { id: "order-reports", label: "Laporan Pesanan", description: "Melihat dan mengekspor laporan pesanan." },
  { id: "catalog", label: "Katalog", description: "Mengelola daftar produk dan layanan." },
  { id: "works", label: "Karya", description: "Mengelola portofolio karya siswa." },
  { id: "finance", label: "Keuangan", description: "Mencatat pemasukan dan pengeluaran." },
  { id: "reports", label: "Laporan Keuangan", description: "Melihat grafik dan rekap keuangan." },
  { id: "contacts", label: "Pesan Kontak", description: "Melihat pesan masuk dari formulir kontak." },
  { id: "scanner", label: "Scan QR", description: "Memindai QR nota pelanggan." },
  { id: "tools-generator", label: "Generator QR & PDF", description: "Membuat QR Code kustom dan mengonversi berkas/gambar ke PDF." },
  { id: "petugas", label: "Petugas TEFA", description: "Mengisi dan melihat laporan absensi petugas TEFA." },
  { id: "history", label: "Riwayat Login", description: "Melihat log keamanan aktivitas login." },
] as const;

export type AdminPermissionId = typeof ADMIN_PERMISSIONS[number]["id"];

export interface AdminSessionUser {
  id: number;
  username: string;
  role: "superadmin" | "admin_tefa";
  className?: string;
  permissions: string[];
}

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("ADMIN_SESSION_SECRET wajib diisi dengan secret acak minimal 32 byte.");
  }
  return secret;
}

function getCredentials() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password || password.length < 12) {
    throw new Error("Atur ADMIN_USERNAME dan ADMIN_PASSWORD (minimal 12 karakter) di .env.local.");
  }
  return { username, password };
}

function fixedTimeCompare(left: string, right: string) {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
  return `pbkdf2:sha512:100000:${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split(":");
    if (parts.length !== 5 || parts[0] !== "pbkdf2" || parts[1] !== "sha512") {
      return false;
    }
    const iterations = parseInt(parts[2], 10);
    const salt = parts[3];
    const originalHash = Buffer.from(parts[4], "hex");
    const testHash = pbkdf2Sync(password, salt, iterations, originalHash.length, "sha512");
    return timingSafeEqual(originalHash, testHash);
  } catch {
    return false;
  }
}

export function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate = forwarded?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";
  return candidate.slice(0, 45);
}

export async function authenticateAdmin(
  username: string,
  password: string,
): Promise<{
  success: boolean;
  blocked?: boolean;
  message?: string;
  user?: AdminSessionUser;
}> {
  getSecret();

  // 1. Cek database terlebih dahulu untuk akun admin (Admin Tefa maupun Superadmin yang tersimpan di DB)
  try {
    const dbUser = await getAdminUserByUsername(username);
    if (dbUser) {
      if (dbUser.status === "blocked") {
        return {
          success: false,
          blocked: true,
          message: "Akun ini telah diblokir. Silakan hubungi Superadmin.",
        };
      }

      const passwordValid = verifyPassword(password, dbUser.passwordHash);
      if (!passwordValid) {
        return { success: false, message: "Username atau password tidak benar." };
      }

      return {
        success: true,
        user: {
          id: dbUser.id,
          username: dbUser.username,
          role: dbUser.role,
          className: dbUser.className,
          permissions: dbUser.role === "superadmin"
            ? ADMIN_PERMISSIONS.map((p) => p.id)
            : dbUser.permissions,
        },
      };
    }
  } catch (error) {
    console.error("Gagal memeriksa akun admin dari database:", error);
  }

  // 2. Jika tidak ada di DB, periksa kredensial default root dari .env.local
  const credentials = getCredentials();
  const usernameMatches = fixedTimeCompare(username, credentials.username);
  const passwordMatches = fixedTimeCompare(password, credentials.password);

  if (usernameMatches && passwordMatches) {
    return {
      success: true,
      user: {
        id: 0,
        username: credentials.username,
        role: "superadmin",
        className: "",
        permissions: ADMIN_PERMISSIONS.map((p) => p.id),
      },
    };
  }

  return { success: false, message: "Username atau password tidak benar." };
}

export function getNextShiftCutoffUnix(nowMs = Date.now()): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date(nowMs));
  const p: Record<string, string> = {};
  for (const part of parts) {
    p[part.type] = part.value;
  }
  const hour = parseInt(p.hour, 10);
  const targetDate = new Date(Date.UTC(parseInt(p.year, 10), parseInt(p.month, 10) - 1, parseInt(p.day, 10)));
  if (hour >= 14) {
    targetDate.setUTCDate(targetDate.getUTCDate() + 1);
  }
  const y = targetDate.getUTCFullYear();
  const m = targetDate.getUTCMonth();
  const d = targetDate.getUTCDate();
  // 14:00:00 WIB = 07:00:00 UTC
  const cutoffUtcMs = Date.UTC(y, m, d, 7, 0, 0);
  return Math.floor(cutoffUtcMs / 1000);
}

export function createAdminSession(userOrUsername: AdminSessionUser | string) {
  const now = Math.floor(Date.now() / 1000);
  const nextCutoff = getNextShiftCutoffUnix(now * 1000);
  // Sesi dibatasi maksimal durasi normal atau hingga jam 14:00 WIB rotasi shift
  const maxShiftSeconds = Math.max(60, nextCutoff - now);
  const effectiveMaxAge = Math.min(SESSION_DURATION_SECONDS, maxShiftSeconds);
  const expiresAt = now + effectiveMaxAge;

  const user: AdminSessionUser = typeof userOrUsername === "string"
    ? {
        id: 0,
        username: userOrUsername,
        role: "superadmin",
        className: "",
        permissions: ADMIN_PERMISSIONS.map((p) => p.id),
      }
    : userOrUsername;

  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      username: user.username,
      role: user.role,
      className: user.className || "",
      permissions: user.permissions || [],
      expiresAt,
      nonce: randomUUID(),
    }),
  ).toString("base64url");

  const signature = createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return { token: `${payload}.${signature}`, maxAge: effectiveMaxAge };
}

export function verifyAdminSessionToken(token: string | undefined): AdminSessionUser | null {
  if (!token) return null;
  try {
    const [payload, signature, extra] = token.split(".");
    if (!payload || !signature || extra) return null;
    const expected = createHmac("sha256", getSecret()).update(payload).digest("base64url");
    if (!fixedTimeCompare(signature, expected)) return null;

    const session: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!session || typeof session !== "object") return null;

    const data = session as {
      id?: unknown;
      username?: unknown;
      role?: unknown;
      className?: unknown;
      permissions?: unknown;
      expiresAt?: unknown;
    };

    if (typeof data.username !== "string" || typeof data.expiresAt !== "number") return null;
    if (data.expiresAt <= Math.floor(Date.now() / 1000)) return null;

    const role = data.role === "admin_tefa" ? "admin_tefa" : "superadmin";
    const permissions = Array.isArray(data.permissions)
      ? data.permissions.filter((p): p is string => typeof p === "string")
      : (role === "superadmin" ? ADMIN_PERMISSIONS.map((p) => p.id) : []);

    return {
      id: typeof data.id === "number" ? data.id : 0,
      username: data.username,
      role,
      className: typeof data.className === "string" ? data.className : "",
      permissions,
    };
  } catch {
    return null;
  }
}

export function verifyAdminSession(token: string | undefined): boolean {
  return verifyAdminSessionToken(token) !== null;
}

export function getAdminSession(request: Request): AdminSessionUser | null {
  try {
    const cookieHeader = request.headers.get("cookie") ?? "";
    const token = cookieHeader.split(";").map((part) => part.trim())
      .find((part) => part.startsWith(`${ADMIN_SESSION_COOKIE}=`))
      ?.slice(ADMIN_SESSION_COOKIE.length + 1);
    return verifyAdminSessionToken(token ? decodeURIComponent(token) : undefined);
  } catch {
    return null;
  }
}

export function isAdminRequest(request: Request): boolean {
  return getAdminSession(request) !== null;
}

export function isSuperAdminRequest(request: Request): boolean {
  const session = getAdminSession(request);
  return session !== null && session.role === "superadmin";
}

export function hasAdminPermission(request: Request, permission: string): boolean {
  const session = getAdminSession(request);
  if (!session) return false;
  if (session.role === "superadmin") return true;
  return session.permissions.includes(permission);
}

export function unauthorizedAdminResponse(message = "Sesi admin tidak valid atau sudah berakhir. Silakan login kembali.") {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbiddenAdminResponse(message = "Akses ditolak. Fitur ini hanya dapat diakses oleh Superadmin.") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function setAdminSessionCookie(response: NextResponse, token: string, maxAge: number) {
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge,
  });
}
