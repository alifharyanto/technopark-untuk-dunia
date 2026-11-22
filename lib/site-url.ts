import "server-only";

import { headers } from "next/headers";

export async function getSiteOrigin() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredUrl) {
    const url = new URL(configuredUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("NEXT_PUBLIC_SITE_URL harus menggunakan HTTP atau HTTPS.");
    }
    return url;
  }

  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim()
    || requestHeaders.get("host")?.split(",")[0]?.trim();
  if (!host) throw new Error("Situs tidak dapat membentuk URL kanonis tanpa NEXT_PUBLIC_SITE_URL atau host request.");

  const forwardedProtocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProtocol || (host.startsWith("localhost") ? "http" : "https");
  return new URL(`${protocol}://${host}`);
}
