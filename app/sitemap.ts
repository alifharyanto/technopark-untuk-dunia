import type { MetadataRoute } from "next";
import { getPublishedKarya } from "@/lib/karya-cache";
import { getSiteOrigin } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await getSiteOrigin();
  const staticPaths = ["/", "/tentang", "/katalog", "/karya", "/kontak", "/booking"];
  const staticPages: MetadataRoute.Sitemap = staticPaths.map((pathname) => ({
    url: new URL(pathname, origin).toString(),
    changeFrequency: pathname === "/" ? "weekly" : "monthly",
    priority: pathname === "/" ? 1 : pathname === "/karya" ? 0.8 : 0.7,
  }));
  const karyaPages = (await getPublishedKarya()).map((item) => ({
    url: new URL(`/karya/${encodeURIComponent(item.slug)}`, origin).toString(),
    lastModified: item.updatedAt,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  return [...staticPages, ...karyaPages];
}
