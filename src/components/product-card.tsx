import Image from "next/image";
import Link from "next/link";
import { HeartIcon } from "@/components/icons";
import { formatPrice, stockStatus, unitsInStock, type Product } from "@/lib/catalog";

export function ProductCard({
  product,
  sizes = "(min-width: 80rem) 25vw, (min-width: 48rem) 33vw, 50vw",
}: {
  product: Product;
  sizes?: string;
}) {
  const [image] = product.images;
  const soldOut = stockStatus(unitsInStock(product)) === "out_of_stock";
  const badge = soldOut ? "Sold out" : product.badge;

  return (
    <article className="group relative">
      <div className="media-product">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes={sizes}
          className={`object-cover! transition-transform duration-700 ease-luxe group-hover:scale-[1.03] ${soldOut ? "opacity-60" : ""}`}
        />
        {badge && (
          <span className="eyebrow absolute top-3 left-3 bg-paper px-2 py-1.5">{badge}</span>
        )}
        <button
          type="button"
          className="btn-icon absolute top-1.5 right-1.5 z-10 scale-90 bg-paper/85 hover:bg-paper"
          aria-label={`Add ${product.name} to wishlist`}
        >
          <HeartIcon />
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-0.5 pr-2">
        <p className="text-caption text-muted">{product.category}</p>
        <h3 className="text-body-sm">
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>
        <p className="text-body-sm text-muted">{formatPrice(product.price)}</p>
      </div>
    </article>
  );
}
