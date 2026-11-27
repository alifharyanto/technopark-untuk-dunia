"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
  label?: string;
  onPageChange?: (page: number) => void;
};

function getVisiblePages(currentPage: number, totalPages: number) {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1);
  if (currentPage <= 3) return [1, 2, 3, 4, "start-gap", totalPages] as const;
  if (currentPage >= totalPages - 2) {
    return [1, "end-gap", totalPages - 3, totalPages - 2, totalPages - 1, totalPages] as const;
  }
  return [1, "start-gap", currentPage - 1, currentPage, currentPage + 1, "end-gap", totalPages] as const;
}

export function Pagination({
  currentPage,
  totalPages,
  hrefForPage,
  label = "Pagination",
  onPageChange,
}: PaginationProps) {
  if (totalPages < 2) return null;

  const pages = getVisiblePages(currentPage, totalPages);

  return (
    <nav className="ui-pagination" aria-label={label}>
      {onPageChange ? (
        <button className="ui-pagination-control" type="button" onClick={() => onPageChange?.(Math.max(1, currentPage - 1))} aria-label="Halaman sebelumnya" disabled={currentPage <= 1}>
          <ChevronLeft size={17} aria-hidden="true" /><span>Sebelumnya</span>
        </button>
      ) : (
        <Link className="ui-pagination-control" href={hrefForPage(Math.max(1, currentPage - 1))} aria-label="Halaman sebelumnya" aria-disabled={currentPage <= 1} tabIndex={currentPage <= 1 ? -1 : undefined}>
          <ChevronLeft size={17} aria-hidden="true" /><span>Sebelumnya</span>
        </Link>
      )}
      <ol className="ui-pagination-pages">
        {pages.map((page, index) => typeof page === "number" ? (
          <li key={page}>
            onPageChange ? (
              <button className="ui-pagination-page" type="button" onClick={() => onPageChange?.(page)} aria-current={page === currentPage ? "page" : undefined} aria-label={`Halaman ${page}`}>
                {page}
              </button>
            ) : (
              <Link className="ui-pagination-page" href={hrefForPage(page)} aria-current={page === currentPage ? "page" : undefined} aria-label={`Halaman ${page}`}>
                {page}
              </Link>
            )
          </li>
        ) : (
          <li key={`${page}-${index}`} aria-hidden="true" className="ui-pagination-ellipsis">…</li>
        ))}
      </ol>
      {onPageChange ? (
        <button className="ui-pagination-control" type="button" onClick={() => onPageChange?.(Math.min(totalPages, currentPage + 1))} aria-label="Halaman berikutnya" disabled={currentPage >= totalPages}>
          <span>Selanjutnya</span><ChevronRight size={17} aria-hidden="true" />
        </button>
      ) : (
        <Link className="ui-pagination-control" href={hrefForPage(Math.min(totalPages, currentPage + 1))} aria-label="Halaman berikutnya" aria-disabled={currentPage >= totalPages} tabIndex={currentPage >= totalPages ? -1 : undefined}>
          <span>Selanjutnya</span><ChevronRight size={17} aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}
