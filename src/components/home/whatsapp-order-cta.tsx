"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle, Phone, ShoppingBag } from "lucide-react";
import { siteConfig } from "@/lib/brand";
import { useLanguage } from "@/i18n/language-context";

/**
 * Conversion-focused WhatsApp & Direct Order Concierge Banner
 * Placed right above the footer for Bangladeshi shoppers who prefer quick
 * confirmation or assistance before ordering.
 */
export function WhatsAppOrderCta() {
  const { locale } = useLanguage();
  const waDigits = (siteConfig.whatsapp || siteConfig.phone).replace(/[^0-9]/g, "");
  const prefill = encodeURIComponent(
    locale === "bn"
      ? "আসসালামু আলাইকুম, আমি Al-Rakib.com থেকে একটি প্রোডাক্ট অর্ডার করতে চাই।"
      : "Hello! I would like assistance ordering from Al-Rakib.com."
  );
  const waHref = `https://wa.me/${waDigits}?text=${prefill}`;

  return (
    <section className="bg-background py-10 md:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-10 text-primary-foreground shadow-xl sm:px-10 md:py-12 lg:px-14">
          {/* Subtle decorative gold glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-[#25D366]/10 blur-3xl"
          />

          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
                <ShoppingBag className="h-3.5 w-3.5" />
                {locale === "bn" ? "সহজ ও দ্রুত অর্ডার সাপোর্ট" : "Instant Order Support"}
              </span>
              <h2 className="mt-3 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
                {locale === "bn"
                  ? "পছন্দের পণ্য বেছে নিতে বা অর্ডার করতে সাহায্য লাগবে?"
                  : "Need help choosing a product or placing an order?"}
              </h2>
              <p className="mt-2 text-sm text-primary-foreground/75 sm:text-base">
                {locale === "bn"
                  ? "সরাসরি আমাদের হোয়াটসঅ্যাপে মেসেজ করুন অথবা কল করুন — প্রতিদিন সকাল ১০টা থেকে রাত ১০টা পর্যন্ত আমাদের টিম আপনার সেবায় প্রস্তুত।"
                  : "Message us directly on WhatsApp or call our hotline — our team is available everyday from 10:00 AM to 10:00 PM."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#1ebe5d] hover:scale-[1.02]"
              >
                <MessageCircle className="h-4 w-4" />
                {locale === "bn" ? "WhatsApp-এ অর্ডার করুন" : "Order on WhatsApp"}
              </a>

              <a
                href={`tel:${siteConfig.phone}`}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-bold text-accent-foreground shadow-lg transition-all hover:bg-accent/90 hover:scale-[1.02]"
              >
                <Phone className="h-4 w-4" />
                {siteConfig.phone}
              </a>

              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:border-accent hover:text-accent"
              >
                {locale === "bn" ? "সব প্রোডাক্ট" : "Browse All"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
