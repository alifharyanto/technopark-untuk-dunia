import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { CatalogItem } from "@/lib/data";
import { formatRupiah } from "@/lib/data";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";

export function ProductCard({ item }: { item: CatalogItem }) {
  const isService = item.category === "Layanan";
  const printingUrl = item.slug === "printing" || item.name.toLocaleLowerCase("id-ID") === "printing"
    ? "/print/detail/booking"
    : "/booking";

  return (
    <article className="product-card">
      <div className="product-card-image">
        <Image src={item.image} alt={item.name} fill sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw" />
        <Badge variant="secondary" className="product-card-category">{item.category}</Badge>
      </div>
      <div className="product-card-content">
        <h3>{item.name}</h3>
        <p className="product-card-description">{item.description}</p>
        <div className="product-card-footer">
          <div>
            <strong>{formatRupiah(item.price)}</strong>
            {!isService && <small>{item.stock > 0 ? `Stok ${item.stock}` : "Stok habis"}</small>}
          </div>
          <ButtonLink href={isService ? printingUrl : `/katalog/${encodeURIComponent(item.slug)}`} variant="outline" size="sm" aria-label={`${isService ? "Booking" : "Lihat"} ${item.name}`}>
            {isService ? "Booking" : "Lihat detail"} <ArrowUpRight size={15} />
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
