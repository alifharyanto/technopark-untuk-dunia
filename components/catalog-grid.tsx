"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { fetchCatalog } from "@/lib/api";
import type { CatalogItem } from "@/lib/data";

export default function CatalogGrid() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchCatalog().then(setItems).catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchCat = category === "Semua" || item.category === category;
      const matchQuery =
        query.trim() === "" ||
        `${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [category, items, query]);

  return (
    <div className="catalog-wrap">
      <div className="filter-bar">
        <div className="search-box">
          <Search size={15} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari produk atau layanan..."
          />
        </div>

        <div className="cat-buttons">
          {["Semua", "Produk", "Layanan"].map((c) => (
            <button
              key={c}
              type="button"
              className={`cat-btn ${category === c ? "active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="catalog-grid">
        {filtered.map((item, index) => (
          <ProductCard key={item.id} item={item} index={index} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="empty-text">Tidak ada item yang sesuai.</p>
      )}
    </div>
  );
}
