"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { EmptyState, CardSkeletons } from "@/components/public-ui";
import { fetchCatalog } from "@/lib/api";
import type { CatalogItem } from "@/lib/data";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function CatalogGrid() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchCatalog()
      .then((result) => {
        if (active) setItems(result);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Katalog gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");
    return items.filter((item) => {
      const matchCategory = category === "Semua" || item.category === category;
      const matchQuery = !normalizedQuery || `${item.name} ${item.description}`.toLocaleLowerCase("id-ID").includes(normalizedQuery);
      return matchCategory && matchQuery;
    });
  }, [category, items, query]);

  return (
    <div className="catalog-wrap">
      <div className="catalog-toolbar">
        <label className="catalog-search">
          <Search size={17} aria-hidden="true" />
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari produk atau layanan" aria-label="Cari produk atau layanan" />
        </label>
        <Tabs className="catalog-filter-tabs" value={category} onValueChange={(value) => setCategory(value ?? "Semua")}>
          <TabsList aria-label="Filter kategori katalog">
            {["Semua", "Produk", "Layanan"].map((item) => <TabsTrigger key={item} value={item}>{item}</TabsTrigger>)}
          </TabsList>
        </Tabs>
      </div>
      {loading ? <CardSkeletons /> : error ? (
        <p className="public-load-error" role="alert">{error}</p>
      ) : filtered.length ? (
        <div className="public-product-grid catalog-page-grid">
          {filtered.map((item) => <ProductCard key={item.id} item={item} />)}
        </div>
      ) : (
        <div className="catalog-empty">
          <EmptyState title="Tidak ada item yang sesuai" description="Coba ubah kata pencarian atau pilih kategori lain." />
        </div>
      )}
    </div>
  );
}
