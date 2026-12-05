"use client";

import * as React from "react";
import Link from "next/link";
import { useLogoUrl } from "@/components/logo";
import {
  Facebook,
  Instagram,
  Youtube,
  Mail,
  Phone,
  MapPin,
  Truck,
  ShieldCheck,
  RefreshCw,
  Headphones,
  Clock,
  MessageCircle,
  CreditCard,
  Banknote,
  Package,
} from "lucide-react";
import { siteConfig, footerNav } from "@/lib/brand";
import { useLanguage } from "@/i18n/language-context";

const socials = [
  {
    icon: Facebook,
    href: siteConfig.social.facebook,
    label: "Facebook",
    hoverClass: "hover:border-[#1877F2] hover:bg-[#1877F2] hover:text-white",
    iconClass: "text-[#1877F2]",
  },
  {
    icon: Instagram,
    href: siteConfig.social.instagram,
    label: "Instagram",
    hoverClass: "hover:border-[#E4405F] hover:bg-[#E4405F] hover:text-white",
    iconClass: "text-[#E4405F]",
  },
  {
    icon: Youtube,
    href: siteConfig.social.youtube,
    label: "YouTube",
    hoverClass: "hover:border-[#FF0000] hover:bg-[#FF0000] hover:text-white",
    iconClass: "text-[#FF0000]",
  },
].filter((s) => s.href);

/**
 * Flagship E-Commerce Footer — Al-Rakib.com
 * Deep charcoal + signature brand gold (#fedc00) with trust strip,
 * WhatsApp/hotline callout, structured navigation, and Bangladeshi
 * payment & delivery badges.
 */
export function SiteFooter() {
  const { t, locale } = useLanguage();
  const logoUrl = useLogoUrl();
  const waDigits = (siteConfig.whatsapp || siteConfig.phone).replace(/[^0-9]/g, "");
  const waHref = `https://wa.me/${waDigits}`;

  const promises = [
    {
      icon: Banknote,
      title: locale === "bn" ? "ক্যাশ অন ডেলিভারি" : "Cash on Delivery",
      sub: locale === "bn" ? "পণ্য হাতে পেয়ে টাকা দিন" : "Pay when you receive",
    },
    {
      icon: Truck,
      title: locale === "bn" ? "সারা দেশে দ্রুত ডেলিভারি" : "Fast Nationwide Delivery",
      sub: locale === "bn" ? "ঢাকায় ৳৭০ · বাইরে ৳১২০" : "Dhaka ৳70 · Outside ৳120",
    },
    {
      icon: ShieldCheck,
      title: locale === "bn" ? "১০০% কোয়ালিটি নিশ্চিত" : "Quality Guaranteed",
      sub: locale === "bn" ? "প্রতিটি পণ্য যাচাইকৃত" : "Carefully inspected items",
    },
    {
      icon: RefreshCw,
      title: locale === "bn" ? "সহজ রিটার্ন ও এক্সচেঞ্জ" : "Easy Exchange Policy",
      sub: locale === "bn" ? "৭ দিনের সহজ পরিবর্তন" : "Hassle-free 7-day support",
    },
  ];

  return (
    <footer className="mt-auto border-t-4 border-accent bg-primary text-primary-foreground">
      {/* Top Brand Promise Bar */}
      <div className="border-b border-primary-foreground/10 bg-primary-foreground/[0.03]">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {promises.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3 rounded-xl border border-primary-foreground/10 bg-primary-foreground/[0.03] px-3.5 py-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-primary-foreground sm:text-sm">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-primary-foreground/60">
                      {item.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 4-Column Flagship Content */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-14 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: Brand Identity + Hotline + Social (4 cols) */}
          <div className="lg:col-span-4">
            <Link href="/" aria-label="Al-Rakib .com - Home" className="mb-4 inline-block">
              <div className="relative aspect-[2/1] h-20 overflow-hidden">
                <img
                  src={logoUrl}
                  alt="Al-Rakib .com"
                  className="h-full w-full object-contain object-left"
                />
              </div>
            </Link>
            <p className="mb-5 max-w-sm text-xs leading-relaxed text-primary-foreground/70 sm:text-sm">
              {locale === "bn"
                ? "মানসম্মত ব্যাগ, পাঞ্জাবি, ফ্যাশন ও নিত্যপ্রয়োজনীয় পণ্যের বিশ্বস্ত অনলাইন শপ — সেরা দামে দ্রুত হোম ডেলিভারি সারা বাংলাদেশে।"
                : "Your trusted online destination for quality bags, Panjabis, fashion & everyday essentials — delivered fast across Bangladesh."}
            </p>

            {/* Hotline + WhatsApp Callout */}
            <div className="mb-5 flex flex-wrap gap-2.5">
              <a
                href={`tel:${siteConfig.phone}`}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-xs font-bold text-accent-foreground shadow-sm transition-all hover:bg-accent/90"
              >
                <Phone className="h-3.5 w-3.5" />
                {siteConfig.phone}
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[#25D366]/50 bg-[#25D366]/15 px-3.5 py-2 text-xs font-bold text-[#4ade80] transition-all hover:bg-[#25D366] hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-2.5">
              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className={`group flex h-9 w-9 items-center justify-center rounded-full border border-primary-foreground/20 bg-primary-foreground/5 transition-all hover:scale-105 ${social.hoverClass}`}
                  >
                    <Icon className={`h-4 w-4 transition-colors group-hover:text-white ${social.iconClass}`} />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Column 2: Quick Shop Links (2 cols) */}
          <div className="lg:col-span-2">
            <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {locale === "bn" ? "শপ করুন" : footerNav.shop.title}
            </h3>
            <ul className="space-y-2.5">
              {footerNav.shop.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-primary-foreground/70 transition-colors hover:text-accent"
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/wishlist"
                  className="text-sm text-primary-foreground/70 transition-colors hover:text-accent"
                >
                  {locale === "bn" ? "উইশলিস্ট" : "Wishlist"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Service & Policies (3 cols) */}
          <div className="lg:col-span-3">
            <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {locale === "bn" ? "কাস্টমার সার্ভিস" : footerNav.customer.title}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/track-order"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-opacity hover:opacity-80"
                >
                  <Package className="h-3.5 w-3.5" />
                  {locale === "bn" ? "অর্ডার ট্র্যাক করুন" : "Track My Order"}
                </Link>
              </li>
              {footerNav.customer.links
                .filter((l) => l.href !== "/track-order")
                .map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-primary-foreground/70 transition-colors hover:text-accent"
                    >
                      {link.title}
                    </Link>
                  </li>
                ))}
              {footerNav.policies.links.slice(0, 2).map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-primary-foreground/70 transition-colors hover:text-accent"
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Store Contact + Payment & Delivery (3 cols) */}
          <div className="lg:col-span-3">
            <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {locale === "bn" ? "যোগাযোগ ও পেমেন্ট" : "Contact & Payment"}
            </h3>

            <div className="space-y-2.5 text-xs text-primary-foreground/75">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span className="leading-relaxed">{siteConfig.address}</span>
              </p>
              <a
                href={`mailto:${siteConfig.email}`}
                className="flex items-center gap-2.5 transition-colors hover:text-accent"
              >
                <Mail className="h-4 w-4 shrink-0 text-accent" />
                <span>{siteConfig.email}</span>
              </a>
              <p className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-accent" />
                <span>
                  {locale === "bn"
                    ? "প্রতিদিন সকাল ১০টা – রাত ১০টা"
                    : "Everyday: 10:00 AM – 10:00 PM"}
                </span>
              </p>
            </div>

            {/* Payment Methods Strip */}
            <div className="mt-5 rounded-xl border border-primary-foreground/10 bg-primary-foreground/[0.04] p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary-foreground/60">
                <CreditCard className="h-3.5 w-3.5 text-accent" />
                {locale === "bn" ? "পেমেন্ট মাধ্যম" : "We Accept"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-md bg-accent px-2 py-1 text-[10px] font-bold text-accent-foreground">
                  Cash on Delivery
                </span>
                <span className="rounded-md bg-[#E2136E] px-2 py-1 text-[10px] font-bold text-white">
                  bKash
                </span>
                <span className="rounded-md bg-[#F6921E] px-2 py-1 text-[10px] font-bold text-white">
                  Nagad
                </span>
                <span className="rounded-md bg-[#8C3494] px-2 py-1 text-[10px] font-bold text-white">
                  Rocket
                </span>
                <span className="rounded-md bg-white/15 px-2 py-1 text-[10px] font-semibold text-white">
                  VISA / Card
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="border-t border-primary-foreground/10 bg-black/25">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-center text-xs text-primary-foreground/65 sm:text-left">
              © {new Date().getFullYear()} {siteConfig.name}. {t("footer.rights")}{" "}
              <span className="mx-1 text-primary-foreground/30">·</span>
              <a
                href="https://cynlex.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-accent hover:underline"
              >
                Managed by Cynlex Digital
              </a>
            </p>
            <div className="flex items-center gap-4">
              <Link
                href="/privacy"
                className="text-xs text-primary-foreground/55 transition-colors hover:text-accent"
              >
                Privacy
              </Link>
              <Link
                href="/terms"
                className="text-xs text-primary-foreground/55 transition-colors hover:text-accent"
              >
                Terms
              </Link>
              <a
                href="https://cynlex.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center transition-opacity hover:opacity-90"
                aria-label="Cynlex Digital"
              >
                <img
                  src="/api/uploads/general/1791118247981-t4h49bp6eo.png"
                  alt="Cynlex Digital"
                  className="h-5 w-auto opacity-85 transition-opacity group-hover:opacity-100"
                  loading="lazy"
                  decoding="async"
                />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
