"use client";

import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { Container, ButtonLink } from "@/components/layout/container";
import { useLanguage } from "@/i18n/language-context";

const FALLBACK_GRADIENTS = [
  "linear-gradient(135deg, #1a1a1f, #36454f)",
  "linear-gradient(135deg, #b8860b, #8b6f47)",
  "linear-gradient(135deg, #0f5132, #2d5a27)",
  "linear-gradient(135deg, #5c1a1b, #1a1a1f)",
];

interface FeaturedCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  productCount?: number;
}

export function FeaturedCategoriesClient({ featured }: { featured: FeaturedCategory[] }) {
  const { t, locale } = useLanguage();

  if (featured.length === 0) return null;

  return (
    <section className="bg-background py-10 md:py-14">
      <Container>
        <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
          <div>
            <p className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-accent-text">
              <LayoutGrid className="h-3.5 w-3.5" />
              {locale === "bn" ? "ক্যাটাগরি অনুযায়ী শপিং" : t("categories.eyebrow")}
            </p>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {locale === "bn" ? "জনপ্রিয় ক্যাটাগরি সমূহ" : "Shop by Category"}
            </h2>
          </div>
          <ButtonLink
            href="/shop"
            variant="outline"
            className="shrink-0 rounded-full border-primary/20 px-4 py-2 text-xs font-bold uppercase tracking-wider hover:border-accent hover:bg-accent hover:text-accent-foreground"
          >
            {locale === "bn" ? "সব ক্যাটাগরি" : t("categories.viewAll")}
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </ButtonLink>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:gap-5">
          {featured.map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/shop/${cat.slug}`}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-xl"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                {cat.image ? (
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                ) : (
                  <div
                    className="absolute inset-0 transition-transform duration-500 group-hover:scale-105"
                    style={{ background: FALLBACK_GRADIENTS[idx % FALLBACK_GRADIENTS.length] }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                {cat.productCount != null && cat.productCount > 0 && (
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                    {cat.productCount} {locale === "bn" ? "টি পণ্য" : "Items"}
                  </span>
                )}

                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                  <h3 className="line-clamp-1 text-sm font-bold text-white drop-shadow sm:text-base">
                    {cat.name}
                  </h3>
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-accent transition-all group-hover:gap-2">
                    {locale === "bn" ? "দেখুন" : t("categories.shopNow")}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
