"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, PackageCheck, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { EmptyState, CardSkeletons } from "@/components/public-ui";
import { fetchCatalog } from "@/lib/api";
import type { CatalogItem } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SortMode = "recommended" | "price-asc" | "price-desc" | "name";
const pageSize = 9;

export default function CatalogGrid() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("recommended");
  const [page, setPage] = useState(1);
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
    const result = items.filter((item) => {
      const matchCategory = category === "Semua" || item.category === category;
      const matchQuery = !normalizedQuery || `${item.name} ${item.description}`.toLocaleLowerCase("id-ID").includes(normalizedQuery);
      const matchAvailability = !availableOnly || item.category === "Layanan" || item.stock > 0;
      return matchCategory && matchQuery && matchAvailability;
    });
    if (sortMode === "price-asc") return result.sort((left, right) => left.price - right.price);
    if (sortMode === "price-desc") return result.sort((left, right) => right.price - left.price);
    if (sortMode === "name") return result.sort((left, right) => left.name.localeCompare(right.name, "id-ID"));
    return result;
  }, [availableOnly, category, items, query, sortMode]);

  const productCount = items.filter((item) => item.category === "Produk").length;
  const serviceCount = items.filter((item) => item.category === "Layanan").length;
  const availableCount = items.filter((item) => item.category === "Produk" && item.stock > 0).length;
  const totalPages = Math.ceil(filtered.length / pageSize);
  const visibleItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  function resetFilters() {
    setCategory("Semua");
    setQuery("");
    setAvailableOnly(false);
    setSortMode("recommended");
    setPage(1);
  }

  return (
    <div className="catalog-workspace">
      <div className="catalog-summary-grid" aria-label="Ringkasan katalog">
        <div><span>Total item</span><strong>{loading ? "—" : items.length}</strong><small>Produk dan layanan</small></div>
        <div><span>Produk tersedia</span><strong>{loading ? "—" : availableCount}</strong><small>Stok sesuai data katalog</small></div>
        <div><span>Layanan</span><strong>{loading ? "—" : serviceCount}</strong><small>Booking melalui formulir</small></div>
      </div>
      <div className="catalog-workspace-layout">
        <aside className="catalog-sidebar" aria-label="Filter katalog">
          <div className="catalog-sidebar-heading"><h2><SlidersHorizontal size={17} /> Filter Produk</h2><button type="button" onClick={resetFilters}>Reset</button></div>
          <fieldset className="catalog-filter-group">
            <legend>Kategori produk</legend>
            {[{ value: "Semua", count: items.length }, { value: "Produk", count: productCount }, { value: "Layanan", count: serviceCount }].map((option) => (
              <label className={category === option.value ? "catalog-filter-option selected" : "catalog-filter-option"} key={option.value}>
                <input type="radio" name="catalog-category" value={option.value} checked={category === option.value} onChange={() => { setCategory(option.value); setPage(1); }} />
                <span>{option.value === "Semua" ? "Semua kategori" : option.value}</span><small>{loading ? "—" : option.count}</small>
              </label>
            ))}
          </fieldset>
          <fieldset className="catalog-filter-group">
            <legend>Ketersediaan &amp; layanan</legend>
            <label className="catalog-checkbox-option"><input type="checkbox" checked={availableOnly} onChange={(event) => { setAvailableOnly(event.target.checked); setPage(1); }} /><span>Hanya stok tersedia</span></label>
            <div className="catalog-stock-note"><PackageCheck size={17} /><span>Stok layanan diperbarui bersama katalog.</span></div>
          </fieldset>
          <div className="catalog-help-note"><strong>Pengadaan sekolah &amp; instansi</strong><p>Diskusikan kebutuhan unit atau layanan dalam jumlah besar bersama tim Untuk Dunia.</p><Button variant="outline" size="sm" render={<Link href="/kontak">Hubungi tim</Link>} /></div>
        </aside>
        <section className="catalog-results" aria-label="Hasil katalog">
          <div className="catalog-results-toolbar">
            <label className="catalog-search"><Search size={17} aria-hidden="true" /><Input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Cari PC, SSD, CCTV, layanan..." aria-label="Cari produk atau layanan" /></label>
            <label className="catalog-sort"><span>Urutkan:</span><select value={sortMode} onChange={(event) => { setSortMode(event.target.value as SortMode); setPage(1); }}><option value="recommended">Rekomendasi</option><option value="price-asc">Harga termurah</option><option value="price-desc">Harga termahal</option><option value="name">Nama A–Z</option></select></label>
          </div>
          <div className="catalog-results-subbar"><span>{loading ? "Memuat katalog..." : `Menampilkan ${filtered.length ? (page - 1) * pageSize + 1 : 0}–${Math.min(page * pageSize, filtered.length)} dari ${filtered.length} item`}</span><span className="catalog-quality-note">Informasi stok dan harga mengikuti data katalog</span></div>
          {loading ? <CardSkeletons count={6} /> : error ? (
            <p className="public-load-error" role="alert">{error}</p>
          ) : filtered.length ? (
            <>
              <div className="public-product-grid catalog-page-grid">{visibleItems.map((item) => <ProductCard key={item.id} item={item} />)}</div>
              {totalPages > 1 && <nav className="catalog-pagination" aria-label="Pagination"><Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ArrowLeft size={15} /> Sebelumnya</Button><div>{Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => <Button key={pageNumber} type="button" variant={page === pageNumber ? "default" : "ghost"} size="icon-sm" aria-current={page === pageNumber ? "page" : undefined} aria-label={`Halaman ${pageNumber}`} onClick={() => setPage(pageNumber)}>{pageNumber}</Button>)}</div><Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Selanjutnya <ArrowRight size={15} /></Button></nav>}
            </>
          ) : (
            <div className="catalog-empty"><EmptyState title="Tidak ada item yang sesuai" description="Coba ubah kata pencarian atau pilihan filter." action={<Button type="button" variant="outline" onClick={resetFilters}><RotateCcw size={15} /> Reset filter</Button>} /></div>
          )}
        </section>
      </div>
    </div>
  );
}
