import type { CatalogItem } from "@/lib/data";

export function readCatalogFields(form: FormData): Omit<CatalogItem, "id" | "image"> | null {
  const name = form.get("name");
  const description = form.get("description");
  const rawPrice = form.get("price");
  const category = form.get("category");
  if (typeof name !== "string" || !name.trim() || name.length > 100) return null;
  if (typeof description !== "string" || !description.trim() || description.length > 500) return null;
  if (typeof rawPrice !== "string" || !/^\d+$/.test(rawPrice)) return null;
  const price = Number(rawPrice);
  if (!Number.isSafeInteger(price) || price < 0) return null;
  if (category !== "Produk" && category !== "Layanan") return null;
  return { name: name.trim(), description: description.trim(), price, category };
}
