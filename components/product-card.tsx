import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CatalogItem } from "@/lib/data";
import { formatRupiah } from "@/lib/data";

export function ProductCard({ item, index }: { item: CatalogItem; index?: number }) {
  return (
    <article className="product-card">
      <div className="product-image" style={{ backgroundImage: `url("${item.image}")` }} role="img" aria-label={item.name}>
        <span className="product-index">{String((index ?? 0) + 1).padStart(2, "0")}</span>
        <span className="product-category">{item.category}</span>
      </div>
      <div className="product-content">
        <h3>{item.name}</h3>
        <p>{item.description}</p>
        <div className="product-bottom">
          <strong>{formatRupiah(item.price)}</strong>
          <Link className="round-link" href={item.category === "Layanan" ? "/booking" : "/katalog"} aria-label={`Lihat ${item.name}`}>
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </article>
  );
}
