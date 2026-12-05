"use client";

import * as React from "react";
import { Truck, RefreshCw, ShieldCheck, Banknote } from "lucide-react";
import { useLanguage } from "@/i18n/language-context";

/**
 * Compact, high-trust Bangladeshi e-commerce strip placed directly beneath
 * the hero banner. Highlights COD, nationwide delivery, quality check, and
 * easy exchange without taking excessive vertical space.
 */
export function TrustBadges() {
  const { locale } = useLanguage();

  const items = [
    {
      icon: Banknote,
      title: locale === "bn" ? "ক্যাশ অন ডেলিভারি" : "Cash on Delivery",
      subtitle: locale === "bn" ? "সারা বাংলাদেশে উপলব্ধ" : "Pay at your doorstep",
    },
    {
      icon: Truck,
      title: locale === "bn" ? "দ্রুত হোম ডেলিভারি" : "Fast Delivery",
      subtitle: locale === "bn" ? "ঢাকায় ৳৭০ · বাইরে ৳১২০" : "Dhaka ৳70 · Outside ৳120",
    },
    {
      icon: ShieldCheck,
      title: locale === "bn" ? "১০০% কোয়ালিটি নিশ্চিত" : "Quality Checked",
      subtitle: locale === "bn" ? "যাচাইকৃত আসল পণ্য" : "100% authentic products",
    },
    {
      icon: RefreshCw,
      title: locale === "bn" ? "সহজ রিটার্ন সুবিধা" : "Easy Exchange",
      subtitle: locale === "bn" ? "৭ দিনের সহজ পরিবর্তন" : "7-day return & exchange",
    },
  ];

  return (
    <section className="border-y border-border/70 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/30 px-3 py-2.5 transition-colors hover:border-accent/60 hover:bg-accent/5 sm:px-4 sm:py-3"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-accent shadow-xs sm:h-11 sm:w-11">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-foreground sm:text-sm">
                    {item.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
