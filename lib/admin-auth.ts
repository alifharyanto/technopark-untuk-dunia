import "server-only";

import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const ADMIN_SESSION_COOKIE = "untuk_dunia_admin";
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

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

export function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate = forwarded?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";
  return candidate.slice(0, 45);
}

export async function authenticateAdmin(username: string, password: string) {
  const credentials = getCredentials();
  getSecret();
  const usernameMatches = fixedTimeCompare(username, credentials.username);
  const passwordMatches = fixedTimeCompare(password, credentials.password);
  return usernameMatches && passwordMatches;
}

export function createAdminSession(username: string) {
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ username, expiresAt: now + SESSION_DURATION_SECONDS, nonce: randomUUID() })).toString("base64url");
  const signature = createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return { token: `${payload}.${signature}`, maxAge: SESSION_DURATION_SECONDS };
}

export function verifyAdminSession(token: string | undefined) {
  if (!token) return false;
  try {
    const [payload, signature, extra] = token.split(".");
    if (!payload || !signature || extra) return false;
    const expected = createHmac("sha256", getSecret()).update(payload).digest("base64url");
    if (!fixedTimeCompare(signature, expected)) return false;
    const session: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!session || typeof session !== "object") return false;
    const data = session as { username?: unknown; expiresAt?: unknown };
    const credentials = getCredentials();
    return data.username === credentials.username
      && typeof data.expiresAt === "number"
      && data.expiresAt > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function isAdminRequest(request: Request) {
  try {
    const cookieHeader = request.headers.get("cookie") ?? "";
    const token = cookieHeader.split(";").map((part) => part.trim())
      .find((part) => part.startsWith(`${ADMIN_SESSION_COOKIE}=`))
      ?.slice(ADMIN_SESSION_COOKIE.length + 1);
    return verifyAdminSession(token ? decodeURIComponent(token) : undefined);
  } catch {
    return false;
  }
}

export function unauthorizedAdminResponse() {
  return NextResponse.json({ error: "Sesi admin tidak valid atau sudah berakhir. Silakan login kembali." }, { status: 401 });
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
