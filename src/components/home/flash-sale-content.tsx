"use client";

import * as React from "react";
import { Flame } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { ButtonLink } from "@/components/layout/container";
import { useLanguage } from "@/i18n/language-context";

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

function useCountdown(targetHours: number = 48) {
  const [timeLeft, setTimeLeft] = React.useState({ hours: targetHours, minutes: 0, seconds: 0 });

  React.useEffect(() => {
    const target = Date.now() + targetHours * 60 * 60 * 1000;
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setTimeLeft({
        hours: Math.floor(diff / (1000 * 60 * 60)),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [targetHours]);

  return timeLeft;
}

function TimeBlock({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent/30 bg-white/10 text-accent shadow-inner backdrop-blur-xs md:h-14 md:w-14">
        <span className="font-serif text-xl font-bold tabular-nums md:text-2xl">
          {String(value).padStart(2, "0")}
        </span>
      </div>
      <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-primary-foreground/65">{label}</span>
    </div>
  );
}

export function FlashSaleContent({ products }: { products: Product[] }) {
  const { t } = useLanguage();
  const time = useCountdown(48);

  if (products.length === 0) return null;

  return (
    <section className="bg-primary text-primary-foreground">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
        <div className="mb-8 flex flex-col items-center gap-5 text-center md:mb-10 md:flex-row md:justify-between md:text-left">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground shadow-lg">
              <Flame className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">{t("flashSale.eyebrow")}</p>
              <h2 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
                {t("flashSale.title")}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <TimeBlock value={time.hours} label={t("flashSale.hours")} />
            <span className="font-serif text-2xl font-bold text-accent">:</span>
            <TimeBlock value={time.minutes} label={t("flashSale.mins")} />
            <span className="font-serif text-2xl font-bold text-accent">:</span>
            <TimeBlock value={time.seconds} label={t("flashSale.secs")} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:gap-5">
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

        <div className="mt-8 text-center md:mt-10">
          <ButtonLink href="/sale" className="rounded-full bg-accent px-7 py-2.5 text-xs font-bold uppercase tracking-wider text-accent-foreground shadow-md hover:bg-accent/90">
            {t("flashSale.shopAll")}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
