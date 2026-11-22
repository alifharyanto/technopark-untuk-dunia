"use client";

import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { CardSkeletons } from "@/components/public-ui";
import { fetchCatalog } from "@/lib/api";
import type { CatalogItem } from "@/lib/data";

export function FeaturedCatalog() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchCatalog()
      .then((result) => {
        if (active) setItems(result.slice(0, 3));
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Katalog pilihan gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  if (loading) return <CardSkeletons />;
  if (error) return <p className="public-load-error" role="alert">{error}</p>;
  if (!items.length) return <p className="public-load-error">Belum ada produk atau layanan yang ditampilkan.</p>;

  return <div className="public-product-grid">{items.map((item) => <ProductCard key={item.id} item={item} />)}</div>;
}
