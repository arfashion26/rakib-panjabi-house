"use client";

import * as React from "react";
import Link from "next/link";
import { useLogoUrl } from "@/components/logo";
import {
  Mail,
  Phone,
  MapPin,
  Truck,
  ShieldCheck,
  RefreshCw,
  Clock,
  MessageCircle,
  CreditCard,
  Banknote,
  Package,
} from "lucide-react";
import { siteConfig, footerNav } from "@/lib/brand";
import { useLanguage } from "@/i18n/language-context";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

/**
 * Flagship E-Commerce Footer — Al-Rakib.com
 * Deep charcoal + signature brand gold (#fedc00) with large brand logo,
 * rich brand-colored social icons, Always Open hours, compact payment badges,
 * and a clean non-breaking bottom copyright bar.
 */
export function SiteFooter() {
  const { t, locale } = useLanguage();
  const logoUrl = useLogoUrl();
  const waDigits = (siteConfig.whatsapp || siteConfig.phone).replace(/[^0-9]/g, "");
  const waHref = `https://wa.me/${waDigits}`;

  const socialLinks = [
    siteConfig.social.facebook
      ? {
          label: "Facebook",
          href: siteConfig.social.facebook,
          icon: FacebookIcon,
          bgClass: "bg-[#1877F2] hover:bg-[#1565c0] shadow-[#1877F2]/30",
        }
      : null,
    siteConfig.social.instagram
      ? {
          label: "Instagram",
          href: siteConfig.social.instagram,
          icon: InstagramIcon,
          bgClass:
            "bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-90 shadow-[#dc2743]/30",
        }
      : null,
    siteConfig.social.youtube
      ? {
          label: "YouTube",
          href: siteConfig.social.youtube,
          icon: YouTubeIcon,
          bgClass: "bg-[#FF0000] hover:bg-[#d90000] shadow-[#FF0000]/30",
        }
      : null,
    {
      label: "WhatsApp",
      href: waHref,
      icon: WhatsAppIcon,
      bgClass: "bg-[#25D366] hover:bg-[#1ebe5d] shadow-[#25D366]/30",
    },
  ].filter(Boolean) as Array<{
    label: string;
    href: string;
    icon: ({ className }: { className?: string }) => React.JSX.Element;
    bgClass: string;
  }>;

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
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
            {promises.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3 rounded-xl border border-primary-foreground/10 bg-primary-foreground/[0.03] px-3 py-2.5"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                    <Icon className="h-4.5 w-4.5" />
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
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: Large Brand Logo + Hotline + Vibrant Social Icons (4 cols) */}
          <div className="lg:col-span-4">
            <Link href="/" aria-label="Al-Rakib .com - Home" className="mb-3 inline-block">
              <div className="relative aspect-[2/1] h-28 overflow-hidden sm:h-32">
                <img
                  src={logoUrl}
                  alt="Al-Rakib .com"
                  className="h-full w-full object-contain object-left"
                />
              </div>
            </Link>
            <p className="mb-4 max-w-sm text-xs leading-relaxed text-primary-foreground/70 sm:text-sm">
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
                className="inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#1ebe5d]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </div>

            {/* Official Filled Brand Social Icons */}
            <div className="flex items-center gap-2.5">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    title={social.label}
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 ${social.bgClass}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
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

          {/* Column 4: Store Contact + Always Open + Compact Payment Strip (3 cols) */}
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
                <span className="font-semibold text-accent">
                  {locale === "bn" ? "সবসময় খোলা (২৪/৭)" : "Always Open (24/7)"}
                </span>
              </p>
            </div>

            {/* Compact Payment Methods Strip */}
            <div className="mt-4 rounded-xl border border-primary-foreground/10 bg-primary-foreground/[0.04] p-2.5">
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-primary-foreground/60">
                <CreditCard className="h-3 w-3 text-accent" />
                {locale === "bn" ? "পেমেন্ট মাধ্যম" : "We Accept"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                  Cash on Delivery
                </span>
                <span className="rounded bg-[#E2136E] px-2 py-0.5 text-[10px] font-bold text-white">
                  bKash
                </span>
                <span className="rounded bg-[#F6921E] px-2 py-0.5 text-[10px] font-bold text-white">
                  Nagad
                </span>
                <span className="rounded bg-[#8C3494] px-2 py-0.5 text-[10px] font-bold text-white">
                  Rocket
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar — clean single-line layout that never breaks awkwardly */}
      <div className="border-t border-primary-foreground/10 bg-black/25">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-2.5 md:flex-row md:gap-4">
            <p className="text-center text-xs text-primary-foreground/70 md:text-left md:whitespace-nowrap">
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
            <div className="flex shrink-0 items-center gap-3.5">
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
                className="flex shrink-0 items-center transition-opacity hover:opacity-100"
                aria-label="Cynlex Digital"
              >
                <img
                  src="/api/uploads/general/1791118247981-t4h49bp6eo.png"
                  alt="Cynlex Digital"
                  className="h-4 w-auto opacity-85"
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
