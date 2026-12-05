"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Flame, Tag, TrendingUp } from "lucide-react";
import { useLanguage } from "@/i18n/language-context";

/**
 * Budget & Deal Quick-Shop Bento Strip
 * Tailored for Bangladeshi online shoppers looking for quick budget filters,
 * best sellers, and active discount deals.
 */
export function BudgetDealsStrip() {
  const { locale } = useLanguage();

  const cards = [
    {
      href: "/shop?maxPrice=1000",
      icon: Tag,
      badge: locale === "bn" ? "বাজেট ফ্রেন্ডলি" : "BEST VALUE",
      title: locale === "bn" ? "৳১,০০০-এর নিচে সেরা পণ্য" : "Top Picks Under ৳1,000",
      desc:
        locale === "bn"
          ? "সাশ্রয়ী দামে কোয়ালিটি প্রোডাক্ট — এখনই দেখে নিন"
          : "Everyday essentials & stylish picks at unbeatable prices",
      cta: locale === "bn" ? "দেখুন" : "Shop Under ৳1,000",
      bg: "bg-gradient-to-br from-primary via-primary to-[#2a2a32] text-primary-foreground",
      badgeClass: "bg-accent text-accent-foreground",
      ctaClass: "text-accent",
    },
    {
      href: "/sale",
      icon: Flame,
      badge: locale === "bn" ? "স্পেশাল ডিসকাউন্ট" : "HOT DEALS",
      title: locale === "bn" ? "ডিসকাউন্ট ও ফ্ল্যাশ অফার" : "Mega Discount Offers",
      desc:
        locale === "bn"
          ? "সীমিত সময়ের জন্য আকর্ষণীয় ছাড়ে পছন্দের পণ্য"
          : "Grab limited-time deals before stock runs out",
      cta: locale === "bn" ? "অফার দেখুন" : "View All Deals",
      bg: "bg-gradient-to-br from-[#8c1d18] via-[#6e1511] to-primary text-white",
      badgeClass: "bg-white/20 text-white",
      ctaClass: "text-accent",
    },
    {
      href: "/best-sellers",
      icon: TrendingUp,
      badge: locale === "bn" ? "সবচেয়ে জনপ্রিয়" : "CUSTOMER FAVORITES",
      title: locale === "bn" ? "বেস্ট সেলার কালেকশন" : "Most Loved Best Sellers",
      desc:
        locale === "bn"
          ? "আমাদের ক্রেতাদের সবচেয়ে বেশি অর্ডার করা পণ্যসমূহ"
          : "Top-ordered products trusted by shoppers nationwide",
      cta: locale === "bn" ? "বেস্ট সেলার দেখুন" : "Shop Best Sellers",
      bg: "bg-gradient-to-br from-accent via-[#f5d000] to-[#e6be00] text-accent-foreground",
      badgeClass: "bg-primary text-accent",
      ctaClass: "text-primary",
    },
  ];

  return (
    <section className="bg-muted/50 py-10 md:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className={`group relative overflow-hidden rounded-2xl p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${card.bg}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${card.badgeClass}`}
                  >
                    <Icon className="h-3 w-3" />
                    {card.badge}
                  </span>
                </div>

                <h3 className="mt-4 font-serif text-xl font-bold leading-snug sm:text-2xl">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-xs opacity-80 sm:text-sm">
                  {card.desc}
                </p>

                <span
                  className={`mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-all group-hover:gap-2.5 ${card.ctaClass}`}
                >
                  {card.cta}
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
