"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { ProductCard } from "@/components/product/product-card";
import { ButtonLink } from "@/components/layout/container";

interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  discount_price: number | null;
  is_featured?: boolean;
  is_best_seller?: boolean;
  is_new_arrival?: boolean;
  is_flash_sale?: boolean;
  status: string;
  sizes?: { size: string; stock: number }[];
  colors?: { name: string; hex_value: string }[];
  images?: { url: string; is_primary: boolean }[];
  rating?: number;
  review_count?: number;
}

export function NewArrivalsContent({ products }: { products: Product[] }) {
  const { t } = useLanguage();
  if (products.length === 0) return null;

  return (
    <section className="bg-background py-10 md:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-accent-text">{t("newArrivals.eyebrow")}</p>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{t("newArrivals.title")}</h2>
          </div>
          <ButtonLink href="/new-arrivals" variant="outline" className="shrink-0 rounded-full border-primary/20 px-4 py-2 text-xs font-bold uppercase tracking-wider hover:border-accent hover:bg-accent hover:text-accent-foreground">
            {t("newArrivals.viewAll")}
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </ButtonLink>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {products.map((product) => (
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
}
