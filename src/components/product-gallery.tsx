"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ProductImage } from "@/lib/catalog";

/**
 * Swipeable, one-image-at-a-time carousel on small screens; on desktop the
 * lead image runs full width with the details in a two-up grid beneath it.
 */
export function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  function onScroll() {
    const el = track.current;
    if (!el) return;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  }

  function goTo(index: number) {
    const el = track.current;
    el?.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <ul
        ref={track}
        onScroll={onScroll}
        aria-label={`${name} images`}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] lg:grid lg:grid-cols-2 lg:gap-grid lg:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        {images.map((image, i) => (
          <li
            key={image.src}
            className="w-full shrink-0 snap-start lg:w-auto lg:first:col-span-2"
            aria-label={`Image ${i + 1} of ${images.length}`}
          >
            <div className="media-product">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes={i === 0 ? "(min-width: 64rem) 58vw, 100vw" : "(min-width: 64rem) 29vw, 100vw"}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                className="object-cover!"
              />
            </div>
          </li>
        ))}
      </ul>

      {images.length > 1 && (
        <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2 lg:hidden">
          {images.map((image, i) => (
            <button
              key={image.src}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className="flex size-6 items-center justify-center"
            >
              <span
                className={`block h-px transition-all duration-300 ease-luxe ${
                  i === active ? "w-5 bg-ink" : "w-2.5 bg-ink/40"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
