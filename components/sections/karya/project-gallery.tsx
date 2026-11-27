"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Code2,
  Gamepad2,
  Handshake,
  MonitorCog,
  Network,
  Search,
  ShieldCheck,
  Tag,
  Wrench,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { formatProjectDate } from "@/components/public-ui";
import type { KaryaItem } from "@/lib/data";

const pageSize = 9;

type ProjectGalleryProps = {
  items: KaryaItem[];
};

function getCategoryIcon(category: string) {
  const cat = category.toLowerCase();
  if (cat.includes("game") || cat.includes("roblox")) return <Gamepad2 size={13} aria-hidden="true" />;
  if (cat.includes("rakit") || cat.includes("pc") || cat.includes("komputer")) return <MonitorCog size={13} aria-hidden="true" />;
  if (cat.includes("jaringan") || cat.includes("wifi") || cat.includes("network")) return <Network size={13} aria-hidden="true" />;
  if (cat.includes("software") || cat.includes("web") || cat.includes("aplikasi") || cat.includes("coding")) return <Code2 size={13} aria-hidden="true" />;
  if (cat.includes("service") || cat.includes("layanan") || cat.includes("laptop") || cat.includes("perbaikan")) return <Wrench size={13} aria-hidden="true" />;
  return <Tag size={13} aria-hidden="true" />;
}

export function ProjectGallery({ items }: ProjectGalleryProps) {
  const categories = useMemo(() => Array.from(new Set(items.map((item) => item.category))), [items]);
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [sortMode, setSortMode] = useState("newest");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");
    const result = items.filter((item) => {
      const matchesCategory = category === "Semua" || item.category === category;
      const matchesQuery =
        !normalizedQuery ||
        `${item.title} ${item.summary} ${item.category} ${item.creatorName} ${item.creatorTeam} ${item.creatorClass} ${item.creatorUnit} ${item.creatorBatch}`
          .toLocaleLowerCase("id-ID")
          .includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });

    return result.sort((left, right) => {
      if (sortMode === "title") return left.title.localeCompare(right.title, "id-ID");
      const leftDate = left.projectDate ?? left.createdAt;
      const rightDate = right.projectDate ?? right.createdAt;
      return sortMode === "oldest" ? leftDate.localeCompare(rightDate) : rightDate.localeCompare(leftDate);
    });
  }, [category, items, query, sortMode]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const visibleItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  function updateCategory(value: string) {
    setCategory(value);
    setPage(1);
  }

  return (
    <>
      <section className="project-page-intro">
        <div className="project-page-container">
          <div className="project-page-heading">
            <div>
              <h1>Karya nyata siswa, bukti keahlian standar industri.</h1>
              <p>Jelajahi proyek dan karya teknologi yang dipublikasikan oleh tim Teaching Factory SMK Wira Buana.</p>
            </div>
            <div className="project-verification">
              <strong>Portofolio Terbit</strong>
              <span>{items.length} karya terdokumentasi</span>
            </div>
          </div>
          <div className="project-metrics-grid">
            <article><span>Jumlah karya</span><strong>{items.length}</strong><small>Proyek terpublikasi</small></article>
            <article><span>Bidang keahlian</span><strong>{categories.length}</strong><small>Kategori dalam portofolio</small></article>
            <article><span>Dokumentasi</span><strong>Lengkap</strong><small>Detail karya & pembuat</small></article>
            <article><span>Teaching Factory</span><strong>SMK Wira Buana</strong><small>Proyek siswa terapan</small></article>
          </div>
        </div>
      </section>

      <section className="project-toolbar" aria-label="Filter karya">
        <div className="project-page-container project-toolbar-inner">
          <div className="project-category-list" role="group" aria-label="Kategori karya">
            <button
              type="button"
              className={category === "Semua" ? "selected" : ""}
              onClick={() => updateCategory("Semua")}
            >
              Semua Karya <span>{items.length}</span>
            </button>
            {categories.map((itemCategory) => (
              <button
                type="button"
                className={category === itemCategory ? "selected" : ""}
                key={itemCategory}
                onClick={() => updateCategory(itemCategory)}
              >
                {itemCategory}{" "}
                <span>{items.filter((item) => item.category === itemCategory).length}</span>
              </button>
            ))}
          </div>

          <div className="project-tools">
            <label className="project-search">
              <Search size={17} aria-hidden="true" />
              <Input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Cari karya, nama pembuat, kelas..."
                aria-label="Cari karya"
              />
            </label>
            <label className="project-sort">
              <span className="sr-only">Urutkan karya</span>
              <select
                value={sortMode}
                onChange={(event) => {
                  setSortMode(event.target.value);
                  setPage(1);
                }}
              >
                <option value="newest">Terbaru</option>
                <option value="oldest">Terlama</option>
                <option value="title">Nama A–Z</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      <div className="project-page-container project-content">
        <div className="project-list-heading">
          <div>
            <h2>Katalog Eksplorasi Proyek</h2>
            <p>Menampilkan {filtered.length} karya terbit sesuai filter.</p>
          </div>
          <span>Klik pada kartu untuk membaca detail dan dokumentasi</span>
        </div>

        {visibleItems.length > 0 ? (
          <>
            <div className="karya-cards-grid">
              {visibleItems.map((item) => (
                <article className="karya-modern-card group" key={item.id}>
                  <Link
                    className="karya-card-link"
                    href={`/karya/${encodeURIComponent(item.slug)}`}
                    aria-label={`Buka karya ${item.title}`}
                  >
                    {/* Background Media & Gradient Overlay */}
                    <div className="karya-card-media">
                      {item.coverImage ? (
                        <Image
                          src={item.coverImage}
                          alt={item.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="karya-card-img"
                        />
                      ) : (
                        <div className="karya-card-placeholder">
                          <span>{item.category}</span>
                        </div>
                      )}
                      <div className="karya-card-gradient" />
                    </div>

                    {/* Top Badges */}
                    <div className="karya-card-top-badges">
                      <span className="karya-badge-status">
                        <span className="karya-status-dot-sm" />
                        Dirilis
                      </span>
                      <span className="karya-badge-category">
                        {getCategoryIcon(item.category)}
                        <span>{item.category}</span>
                      </span>
                    </div>

                    {/* Bottom Content Area */}
                    <div className="karya-card-bottom">
                      <h3 className="karya-card-title">{item.title}</h3>
                      <p className="karya-card-desc">{item.summary}</p>

                      <div className="karya-card-divider" />

                      <div className="karya-card-footer">
                        <div className="karya-card-creator">
                          {item.creatorName ? (
                            <span
                              title={`Pembuat: ${item.creatorName}${item.creatorTeam ? ` (Tim: ${item.creatorTeam})` : ""}${
                                item.creatorClass ? ` (${item.creatorClass})` : ""
                              }${item.creatorBatch ? ` · Angkatan ${item.creatorBatch}` : ""}`}
                            >
                              {item.creatorName}
                              {item.creatorTeam ? ` · Tim ${item.creatorTeam}` : ""}
                              {item.creatorClass ? ` (${item.creatorClass})` : ""}
                              {item.creatorBatch ? ` · Angk. ${item.creatorBatch}` : ""}
                            </span>
                          ) : item.creatorTeam ? (
                            <span>Tim {item.creatorTeam}</span>
                          ) : (
                            <span>SMK Wira Buana</span>
                          )}
                        </div>
                        <div className="karya-card-date">
                          <time dateTime={item.projectDate ?? item.createdAt}>
                            {formatProjectDate(item.projectDate ?? item.createdAt)}
                          </time>
                        </div>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                hrefForPage={(nextPage) => `?page=${nextPage}`}
                onPageChange={setPage}
                label="Navigasi halaman karya"
              />
            )}
          </>
        ) : (
          <div className="project-empty-state">
            <h2>Karya tidak ditemukan</h2>
            <p>Tidak ada karya yang sesuai dengan kata kunci atau kategori yang Anda pilih.</p>
          </div>
        )}
      </div>

      <section className="project-impact-band">
        <div className="project-page-container">
          <div>
            <h2>Dari bangku sekolah menuju portofolio industri yang diakui</h2>
            <p>
              Proyek Teaching Factory memberi ruang praktik bagi siswa dengan arahan instruktur dan kebutuhan nyata.
            </p>
          </div>
          <div className="project-impact-points">
            <span>
              <BadgeCheck size={18} /> Proyek terbit terdokumentasi
            </span>
            <span>
              <ShieldCheck size={18} /> Dibimbing instruktur
            </span>
            <span>
              <Handshake size={18} /> Kolaborasi dengan mitra
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
