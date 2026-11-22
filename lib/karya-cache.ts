import { unstable_cache } from "next/cache";
import { findKaryaSlugRedirect, findPublishedKaryaBySlug, listPublishedKarya } from "@/lib/db";

export const getPublishedKarya = unstable_cache(
  async () => listPublishedKarya(),
  ["published-karya"],
  { revalidate: 300, tags: ["karya"] },
);

export const getPublishedKaryaBySlug = unstable_cache(
  async (slug: string) => findPublishedKaryaBySlug(slug),
  ["published-karya-by-slug"],
  { revalidate: 300, tags: ["karya"] },
);

export const getKaryaRedirect = unstable_cache(
  async (slug: string) => findKaryaSlugRedirect(slug),
  ["karya-slug-redirect"],
  { revalidate: 300, tags: ["karya"] },
);
