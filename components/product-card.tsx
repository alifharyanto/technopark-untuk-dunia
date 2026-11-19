import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CatalogItem } from "@/lib/data";
import { formatRupiah } from "@/lib/data";

export function ProductCard({ item, index }: { item: CatalogItem; index?: number }) {
  const isService = item.category === "Layanan";

  return (
    <article className="card">
      <div
        className="card-image"
        style={{ backgroundImage: `url("${item.image}")` }}
        role="img"
        aria-label={item.name}
      >
        <span className="card-cat">{item.category}</span>
      </div>

      <div className="card-body">
        <h3 className="card-title">{item.name}</h3>
        <p className="card-desc">{item.description}</p>

        <div className="card-foot">
          <strong className="card-price">{formatRupiah(item.price)}</strong>
          <Link
            className="card-btn"
            href={isService ? "/booking" : "/katalog"}
            aria-label={`${isService ? "Booking" : "Detail"} ${item.name}`}
          >
            <span>{isService ? "Booking" : "Detail"}</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
