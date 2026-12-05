"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { useLanguage } from "@/i18n/language-context";
import type { ExplorerProduct } from "./category-product-explorer";

export interface CategorySpotlightGroup {
  id: string;
  name: string;
  slug: string;
  totalCount: number;
  products: ExplorerProduct[];
}

/**
 * Curated Category Collection Spotlights
 * Showcases dedicated 4-product rows for the store's richest categories so
 * visitors can immediately appreciate the store's depth and variety.
 */
export function CategorySpotlights({
  groups,
}: {
  groups: CategorySpotlightGroup[];
}) {
  const { locale } = useLanguage();

  if (groups.length === 0) return null;

  return (
    <>
      {groups.map((group, idx) => {
        const isAlt = idx % 2 === 1;
        return (
          <section
            key={group.id}
            className={isAlt ? "bg-background py-10 md:py-14" : "bg-white py-10 md:py-14"}
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-6 flex items-end justify-between gap-4 border-b border-border/60 pb-4">
                <div>
                  <span className="inline-block rounded-full bg-accent/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-text">
                    {group.totalCount} {locale === "bn" ? "টি প্রোডাক্ট" : "Products"}
                  </span>
                  <h2 className="mt-1.5 font-serif text-xl font-bold tracking-tight text-foreground sm:text-2xl md:text-3xl">
                    {group.name}
                  </h2>
                </div>
                <Link
                  href={`/shop/${group.slug}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/20 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary transition-all hover:border-accent hover:bg-accent hover:text-accent-foreground"
                >
                  {locale === "bn" ? "সব দেখুন" : "View All"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:gap-5">
                {group.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    images={product.images?.map((img) => img.url) || []}
                    sizes={product.sizes}
                    colors={product.colors}
                    rating={product.rating}
                    reviewCount={product.review_count}
                  />
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
