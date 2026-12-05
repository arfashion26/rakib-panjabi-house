"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { useLanguage } from "@/i18n/language-context";
import { cn } from "@/lib/utils";

export interface ExplorerCategory {
  id: string;
  name: string;
  slug: string;
  count: number;
}

export interface ExplorerProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  discount_price: number | null;
  category_id: string;
  stock?: number | null;
  is_featured?: boolean;
  is_best_seller?: boolean;
  is_new_arrival?: boolean;
  is_flash_sale?: boolean;
  sizes?: { size: string; stock: number }[];
  colors?: { name: string; hex_value: string; stock?: number }[];
  images?: { url: string; is_primary: boolean }[];
  rating?: number;
  review_count?: number;
}

export function CategoryProductExplorer({
  categories,
  products,
  totalActiveCount,
}: {
  categories: ExplorerCategory[];
  products: ExplorerProduct[];
  totalActiveCount: number;
}) {
  const { locale } = useLanguage();
  const [activeCatId, setActiveCatId] = React.useState<string>("all");
  const [visibleCount, setVisibleCount] = React.useState<number>(8);

  const filteredProducts = React.useMemo(() => {
    if (activeCatId === "all") return products;
    return products.filter((p) => p.category_id === activeCatId);
  }, [activeCatId, products]);

  const activeCat = categories.find((c) => c.id === activeCatId);
  const displayed = filteredProducts.slice(0, visibleCount);
  const hasMoreInTab = filteredProducts.length > visibleCount;

  if (products.length === 0) return null;

  return (
    <section className="bg-white py-10 md:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-accent-text">
              <Sparkles className="h-3.5 w-3.5" />
              {locale === "bn" ? "আমাদের বিশাল কালেকশন" : "Explore Our Catalog"}
            </p>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {locale === "bn"
                ? `পছন্দের পণ্য বেছে নিন (${totalActiveCount}+ প্রোডাক্ট)`
                : `Browse Top Products (${totalActiveCount}+ Items)`}
            </h2>
          </div>

          <Link
            href={activeCat ? `/shop/${activeCat.slug}` : "/shop"}
            className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-xs transition-all hover:bg-accent hover:text-accent-foreground"
          >
            {activeCat
              ? locale === "bn"
                ? `${activeCat.name}-এর সব দেখুন`
                : `View All ${activeCat.name}`
              : locale === "bn"
              ? "সব প্রোডাক্ট দেখুন"
              : "Shop All Products"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => {
              setActiveCatId("all");
              setVisibleCount(8);
            }}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-all sm:text-sm",
              activeCatId === "all"
                ? "border-primary bg-primary text-accent shadow-sm"
                : "border-border bg-muted/40 text-foreground hover:border-accent hover:bg-accent/15"
            )}
          >
            {locale === "bn" ? "সব প্রোডাক্ট" : "All Products"}
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCatId(cat.id);
                setVisibleCount(8);
              }}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-all sm:text-sm",
                activeCatId === cat.id
                  ? "border-primary bg-primary text-accent shadow-sm"
                  : "border-border bg-muted/40 text-foreground hover:border-accent hover:bg-accent/15"
              )}
            >
              <span>{cat.name}</span>
              <span
                className={cn(
                  "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                  activeCatId === cat.id
                    ? "bg-accent/20 text-accent"
                    : "bg-black/5 text-muted-foreground"
                )}
              >
                {cat.count}
              </span>
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {displayed.map((product) => (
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

        {/* Load More / View Full Category */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {hasMoreInTab && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 8)}
              className="inline-flex items-center gap-2 rounded-full border-2 border-primary bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-primary transition-all hover:bg-primary hover:text-accent sm:text-sm"
            >
              {locale === "bn" ? "আরও প্রোডাক্ট দেখুন" : "Load More Products"}
            </button>
          )}
          <Link
            href={activeCat ? `/shop/${activeCat.slug}` : "/shop"}
            className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-accent-foreground shadow-sm transition-all hover:bg-accent/90 sm:text-sm"
          >
            {locale === "bn" ? "সম্পূর্ণ শপ ভিজিট করুন" : "Explore Full Store"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
