"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { fetchCatalog } from "@/lib/api";
import type { CatalogItem } from "@/lib/data";

export default function CatalogGrid() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCatalog().then(setItems).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Katalog gagal dimuat."));
  }, []);

  const filtered = useMemo(() => items.filter((item) =>
    (category === "Semua" || item.category === category)
    && `${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase()),
  ), [category, items, query]);

  return (
    <>
      <div className="catalog-toolbar">
        <label className="search-field"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari produk atau layanan..." /></label>
        <div className="filter-group" aria-label="Filter katalog">
          <SlidersHorizontal size={16} />
          {["Semua", "Produk", "Layanan"].map((item) => <button key={item} className={category === item ? "filter-button active" : "filter-button"} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
      </div>
      {error ? <div className="empty-state" role="alert">{error}</div> : filtered.length ? <div className="product-grid catalog-page-grid">{filtered.map((item, index) => <ProductCard key={item.id} item={item} index={index} />)}</div> : <div className="empty-state">{items.length ? "Tidak ada katalog yang cocok. Coba kata kunci lain." : "Belum ada produk atau layanan di katalog."}</div>}
      <p className="catalog-count">{filtered.length} item ditampilkan</p>
    </>
  );
}
