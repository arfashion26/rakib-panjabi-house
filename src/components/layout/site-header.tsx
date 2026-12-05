"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  Phone,
  Truck,
  ShieldCheck,
  RefreshCw,
  Package,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  mainNav,
  categories,
  siteConfig,
} from "@/lib/brand";
import { useCart, useWishlist } from "@/lib/store";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { SearchAutocomplete } from "@/components/layout/search-autocomplete";
import { useLanguage } from "@/i18n/language-context";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { useLogoUrl } from "@/components/logo";
import { useCurrency } from "@/i18n/currency-context";
import { BangladeshFlag } from "@/components/ui/bangladesh-flag";

/**
 * Top utility bar — gold accent
 * Layout: phone (left) | quick links (center) | language + currency (right)
 * Combines the old announcement bar with quick page links so customers
 * can reach important pages from anywhere.
 */
function TopBar() {
  const { locale, setLocale, t } = useLanguage();
  const { currency, toggleCurrency } = useCurrency();
  const pathname = usePathname();

  // Quick links shown in the top bar (right side, before lang/currency)
  const quickLinks = [
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
    { href: "/track-order", label: "Track Order" },
    { href: "/blog", label: "Blog" },
  ];

  return (
    <div className="bg-accent text-accent-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-9 items-center justify-between text-xs">
          {/* Left: phone (desktop only) */}
          <div className="hidden items-center gap-2 md:flex">
            <Phone className="h-3 w-3" />
            <span className="font-medium">{siteConfig.phone}</span>
          </div>

          {/* Center: announcement text (mobile shows just this) */}
          <div className="flex-1 text-center md:flex-none">
            <span className="font-medium tracking-wide">
              {t("announcement.text")}
            </span>
          </div>

          {/* Right: quick links + language + currency (desktop only) */}
          <div className="hidden items-center gap-3 md:flex">
            {/* Quick page links */}
            <nav className="flex items-center gap-3">
              {quickLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "font-medium transition-colors hover:text-accent-foreground/70",
                    pathname === link.href && "underline underline-offset-2"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <span className="text-accent-foreground/40">|</span>

            {/* Language toggle */}
            <div className="flex items-center gap-1 rounded-full bg-accent-foreground/10 px-1 py-0.5">
              <button
                onClick={() => setLocale("en")}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
                  locale === "en"
                    ? "bg-accent-foreground text-accent"
                    : "text-accent-foreground/70 hover:text-accent-foreground"
                )}
              >
                EN
              </button>
              <button
                onClick={() => setLocale("bn")}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
                  locale === "bn"
                    ? "bg-accent-foreground text-accent"
                    : "text-accent-foreground/70 hover:text-accent-foreground"
                )}
              >
                বাংলা
              </button>
            </div>
            <span className="text-accent-foreground/40">|</span>

            {/* Currency toggle */}
            <button
              onClick={toggleCurrency}
              className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium transition-colors hover:bg-accent-foreground/10"
              title={`Switch to ${currency === "BDT" ? "USD" : "BDT"}`}
              aria-label={`Switch currency (current: ${currency})`}
            >
              <span className={currency === "BDT" ? "text-accent" : "text-accent-foreground/50"}>
                ৳
              </span>
              <span className={currency === "BDT" ? "text-accent-foreground" : "text-accent-foreground/50"}>
                BDT
              </span>
              <span className="text-accent-foreground/30">/</span>
              <span className={currency === "USD" ? "text-accent" : "text-accent-foreground/50"}>
                $
              </span>
              <span className={currency === "USD" ? "text-accent-foreground" : "text-accent-foreground/50"}>
                USD
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Mega menu for Shop dropdown — DB-driven categories
 */
function ShopMegaMenu() {
  const { t } = useLanguage();
  const [cats, setCats] = React.useState<Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    is_featured: boolean;
  }>>([]);

  React.useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.categories) {
          setCats(data.categories);
        }
      })
      .catch(() => {});
  }, []);

  const featuredCats = cats.filter((c) => c.is_featured).slice(0, 4);
  const allCats = cats.slice(0, 12);

  return (
    <NavigationMenuContent>
      <div className="grid w-[600px] gap-3 p-6 md:grid-cols-[1.5fr_1fr]">
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("products.categories")}
          </h3>
          <ul className="grid grid-cols-2 gap-1">
            {allCats.map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/shop/${cat.slug}`}
                  className="block rounded-md px-3 py-2 text-sm leading-none no-underline transition-colors hover:bg-accent/10 hover:text-accent-text"
                >
                  <div className="font-medium text-foreground">{cat.name}</div>
                  {cat.description && (
                    <div className="line-clamp-1 text-xs text-muted-foreground">
                      {cat.description}
                    </div>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg bg-gradient-to-br from-accent/15 to-accent/5 p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-accent-text">
            {t("categories.title")}
          </h3>
          <div className="space-y-1">
            {featuredCats.map((cat) => (
              <Link
                key={cat.id}
                href={`/shop/${cat.slug}`}
                className="block rounded-md p-2 text-sm no-underline transition-colors hover:bg-white/40"
              >
                <div className="font-medium">{cat.name}</div>
                {cat.description && (
                  <div className="text-xs text-muted-foreground line-clamp-1">
                    {cat.description}
                  </div>
                )}
              </Link>
            ))}
          </div>
          <Link
            href="/shop"
            className="mt-4 block rounded-md bg-primary px-4 py-2 text-center text-xs font-medium uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90"
          >
            {t("shop.browseAll")}
          </Link>
        </div>
      </div>
    </NavigationMenuContent>
  );
}

/**
 * Logo component — rectangular logo image (2:1 aspect ratio).
 * No separate text label — the logo contains the full brand identity.
 */
function HeaderLogo({ size = "md" }: { size?: "sm" | "md" }) {
  const logoUrl = useLogoUrl();
  const height = size === "sm" ? "h-16 sm:h-20" : "h-24 sm:h-28 lg:h-30";
  return (
    <Link href="/" aria-label="Al-Rakib .com - Home" className="flex items-center group">
      <div className={cn("relative shrink-0 overflow-hidden aspect-[2/1] transition-transform group-hover:scale-105", height)}>
        <img
          src={logoUrl}
          alt="Al-Rakib .com"
          className="h-full w-full object-contain object-left"
        />
      </div>
    </Link>
  );
}

/**
 * Desktop header — sleek gold top nav row + dark main bar below
 * Row 1 (gold bg): Navigation menu | language + currency + Track My Order
 * Row 2 (dark bg): Logo | Prominent search bar | BD flag + Wishlist + Account + Cart
 */
function DesktopHeader() {
  const pathname = usePathname();
  const totalItems = useCart((s) => s.getTotalItems());
  const openCart = useCart((s) => s.openCart);
  const wishlistCount = useWishlist((s) => s.productIds.length);
  const { locale, setLocale, t } = useLanguage();
  const { currency, toggleCurrency } = useCurrency();

  // Static nav items — no DB fetch needed (fast, always available).
  // These pages rarely change, so hardcoded is better than API call.
  const navItems = mainNav;

  return (
    <div className="hidden md:block">
      {/* Navigation row — gold background at the very top.
          Layout: DB-driven nav (left) | language + currency + Track My Order (right) */}
      <div className="bg-accent text-accent-foreground">
        <div className="mx-auto max-w-7xl px-4 lg:px-6">
          <div className="flex h-11 items-center justify-between gap-3">
            <nav className="flex-1 overflow-hidden">
              <NavigationMenu>
                <NavigationMenuList className="flex-wrap justify-start gap-1">
                  {navItems.map((item) => (
                    <NavigationMenuItem key={item.href}>
                      <Link href={item.href} legacyBehavior passHref>
                        <NavigationMenuLink
                          className={cn(
                            navigationMenuTriggerStyle(),
                            "h-9 bg-transparent px-4 text-sm font-medium tracking-wide text-accent-foreground/80 hover:bg-accent-foreground hover:text-accent",
                            pathname === item.href && "text-accent-foreground font-semibold underline underline-offset-4"
                          )}
                        >
                          {item.title}
                        </NavigationMenuLink>
                      </Link>
                    </NavigationMenuItem>
                  ))}
                </NavigationMenuList>
              </NavigationMenu>
            </nav>

            {/* Right: language toggle + currency toggle + Track My Order (rightmost) */}
            <div className="flex shrink-0 items-center gap-2">
              {/* Language toggle */}
              <div className="flex items-center gap-1 rounded-full bg-accent-foreground/10 px-1 py-0.5">
                <button
                  onClick={() => setLocale("en")}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
                    locale === "en"
                      ? "bg-accent-foreground text-accent"
                      : "text-accent-foreground/70 hover:text-accent-foreground"
                  )}
                >
                  EN
                </button>
                <button
                  onClick={() => setLocale("bn")}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
                    locale === "bn"
                      ? "bg-accent-foreground text-accent"
                      : "text-accent-foreground/70 hover:text-accent-foreground"
                  )}
                >
                  বাংলা
                </button>
              </div>

              {/* Currency toggle — premium pill-style toggle */}
              <div className="flex items-center gap-0.5 rounded-full bg-accent-foreground/10 p-0.5">
                <button
                  onClick={() => currency !== "BDT" && toggleCurrency()}
                  className={cn(
                    "flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-all",
                    currency === "BDT"
                      ? "bg-accent-foreground text-accent shadow-sm"
                      : "text-accent-foreground/60 hover:text-accent-foreground"
                  )}
                  title="Bangladeshi Taka"
                >
                  ৳ BDT
                </button>
                <button
                  onClick={() => currency !== "USD" && toggleCurrency()}
                  className={cn(
                    "flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-all",
                    currency === "USD"
                      ? "bg-accent-foreground text-accent shadow-sm"
                      : "text-accent-foreground/60 hover:text-accent-foreground"
                  )}
                  title="US Dollar"
                >
                  $ USD
                </button>
              </div>

              {/* Track My Order — prominent link at the far right */}
              <Link
                href="/track-order"
                className="flex shrink-0 items-center gap-1.5 rounded-md bg-accent-foreground px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent transition-colors hover:bg-accent-foreground/90"
              >
                <Package className="h-3.5 w-3.5" />
                Track My Order
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main bar — dark background (logo is gold, needs contrast).
          Logo (left) | Prominent search bar (center) | BD flag + Wishlist + Account + Cart (right) */}
      <div className="border-b border-primary-foreground/10 bg-primary text-primary-foreground shadow-md">
        <div className="mx-auto max-w-7xl px-4 lg:px-6">
          <div className="flex h-28 items-center justify-between gap-4 lg:h-32 lg:gap-6">
            {/* Left: Logo */}
            <div className="flex shrink-0 items-center">
              <HeaderLogo size="md" />
            </div>

            {/* Center: Prominent search bar */}
            <div className="flex-1 max-w-2xl">
              <BigSearchBar />
            </div>

            {/* Right: Bangladesh flag + Wishlist + Account + Cart */}
            <div className="flex shrink-0 items-center gap-2.5 lg:gap-3.5">
              <BangladeshFlag className="hidden h-9 w-12 xl:block" />

              {/* Wishlist */}
              <Link
                href="/wishlist"
                aria-label="Wishlist"
                className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-primary-foreground/15 bg-primary-foreground/5 text-primary-foreground/90 transition-all hover:border-accent/60 hover:bg-primary-foreground/10 hover:text-accent"
              >
                <Heart className="h-5 w-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                )}
              </Link>

              {/* Account / Orders */}
              <Link
                href="/dashboard"
                aria-label="My Account"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary-foreground/15 bg-primary-foreground/5 text-primary-foreground/90 transition-all hover:border-accent/60 hover:bg-primary-foreground/10 hover:text-accent"
              >
                <User className="h-5 w-5" />
              </Link>

              {/* Cart button */}
              <Button
                variant="ghost"
                aria-label="Cart"
                className="relative h-12 gap-2 rounded-xl border border-accent/40 bg-accent px-3.5 text-accent-foreground shadow-sm transition-all hover:bg-accent/90"
                onClick={openCart}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/cart-icon.png"
                  alt="Cart"
                  className="size-7 object-contain"
                />
                <span className="hidden text-xs font-bold uppercase tracking-wide lg:inline">
                  {locale === "bn" ? "কার্ট" : "Cart"}
                </span>
                {totalItems > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-accent shadow ring-2 ring-primary">
                    {totalItems > 99 ? "99+" : totalItems}
                  </span>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Big rectangular search bar — visible in the desktop header (gold bg).
 * Now powered by SearchAutocomplete: live product suggestions dropdown
 * as the user types (debounced, matches name/sku/search_keywords).
 * The dropdown is constrained to the search box width.
 */
function BigSearchBar() {
  return <SearchAutocomplete className="h-12 w-full" />;
}

/**
 * Search bar — compact, expands on focus
 */
function SearchBar() {
  const { t } = useLanguage();
  const [query, setQuery] = React.useState("");
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className="relative">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) {
            window.location.href = `/shop?q=${encodeURIComponent(query.trim())}`;
          }
        }}
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-foreground/50" />
          <input
            type="search"
            placeholder={t("common.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setExpanded(true)}
            onBlur={() => setExpanded(false)}
            className={cn(
              "h-9 rounded-full border border-primary-foreground/20 bg-primary-foreground/5 pl-9 pr-4 text-sm text-primary-foreground placeholder:text-primary-foreground/40 transition-all focus:border-accent focus:bg-primary-foreground/10 focus:outline-none focus:ring-1 focus:ring-accent/30",
              expanded ? "w-56" : "w-40"
            )}
          />
        </div>
      </form>
    </div>
  );
}

/**
 * Mobile header — compact, single row with drawer menu
 * Layout: Menu (left) | Logo (center) | Cart (right)
 */
function MobileHeader() {
  const [open, setOpen] = React.useState(false);
  const [expandedCats, setExpandedCats] = React.useState<Set<string>>(new Set());
  const pathname = usePathname();
  const totalItems = useCart((s) => s.getTotalItems());
  const openCart = useCart((s) => s.openCart);
  const { locale, setLocale, t } = useLanguage();
  const { currency, toggleCurrency } = useCurrency();
  const logoUrl = useLogoUrl();

  // Fetch real categories from DB
  const [dbCategories, setDbCategories] = React.useState<Array<{
    id: string;
    name: string;
    slug: string;
    image?: string | null;
    parent_id?: string | null;
  }>>([]);

  React.useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.categories) {
          setDbCategories(data.categories);
        }
      })
      .catch(() => {});
  }, []);

  const mainCats = dbCategories.filter((c) => !c.parent_id);
  const subCats = dbCategories.filter((c) => c.parent_id);

  function toggleCatExpand(id: string) {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="md:hidden">
      {/* Main bar — dark background (logo is gold, needs contrast).
          Layout: Menu (left) | Logo (center) | Cart (right) */}
      <div className="bg-primary text-primary-foreground">
        <div className="flex h-24 items-center justify-between px-3">
          {/* Left: Menu button */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open menu"
                className="h-11 w-11 text-primary-foreground hover:bg-accent hover:text-accent-foreground"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] overflow-y-auto bg-background p-0">
              <SheetHeader className="border-b border-border bg-primary px-4 py-4">
                <SheetTitle className="flex items-center justify-between">
                  <div className="relative h-16 overflow-hidden aspect-[2/1]">
                    <img
                      src={logoUrl}
                      alt="Al-Rakib .com"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-primary-foreground hover:bg-accent hover:text-accent-foreground"
                    onClick={() => setOpen(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </SheetTitle>
              </SheetHeader>

              {/* Mobile nav — static page links */}
              <div className="flex flex-col gap-0.5 p-3">
                {mainNav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      pathname === item.href
                        ? "bg-accent/10 text-accent-text"
                        : "text-foreground hover:bg-accent/5"
                    )}
                  >
                    {item.title}
                  </Link>
                ))}

                {/* Track My Order — prominent link */}
                <Link
                  href="/track-order"
                  onClick={() => setOpen(false)}
                  className="mt-1 flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2.5 text-sm font-semibold uppercase tracking-wider text-accent-foreground"
                >
                  <Package className="h-4 w-4" />
                  Track My Order
                </Link>

                {/* Categories section — real DB categories with sub-category tree */}
                <div className="my-3 border-t border-border" />
                <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("products.categories")}
                </p>
                <div className="mt-1 space-y-0.5">
                  {mainCats.map((cat) => {
                    const subs = subCats.filter((s) => s.parent_id === cat.id);
                    const isExpanded = expandedCats.has(cat.id);
                    return (
                      <div key={cat.id}>
                        {subs.length > 0 ? (
                          <button
                            onClick={() => toggleCatExpand(cat.id)}
                            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent/5"
                          >
                            <span>{cat.name}</span>
                            <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", isExpanded && "rotate-180")} />
                          </button>
                        ) : (
                          <Link
                            href={`/shop/${cat.slug}`}
                            onClick={() => setOpen(false)}
                            className="flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent/5"
                          >
                            {cat.name}
                          </Link>
                        )}
                        {/* Sub-categories — expandable */}
                        {isExpanded && subs.length > 0 && (
                          <div className="ml-3 border-l border-border pl-2">
                            {subs.map((sub) => (
                              <Link
                                key={sub.id}
                                href={`/shop/${sub.slug}`}
                                onClick={() => setOpen(false)}
                                className="flex items-center gap-2 rounded-md px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent/5 hover:text-foreground"
                              >
                                <span className="text-accent">↳</span>
                                {sub.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Language + Currency toggle */}
                <div className="my-3 border-t border-border" />
                <div className="px-3 space-y-3">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("dashboard.language")}
                    </p>
                    <div className="flex items-center gap-1 rounded-full bg-muted p-1">
                      <button
                        onClick={() => setLocale("en")}
                        className={cn(
                          "flex-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                          locale === "en" ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                        )}
                      >
                        English
                      </button>
                      <button
                        onClick={() => setLocale("bn")}
                        className={cn(
                          "flex-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                          locale === "bn" ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                        )}
                      >
                        বাংলা
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Currency
                    </p>
                    <button
                      onClick={toggleCurrency}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-muted px-3 py-2 text-xs font-medium transition-colors hover:bg-accent/10"
                    >
                      <span className={currency === "BDT" ? "text-accent-text font-bold" : "text-muted-foreground"}>
                        ৳ BDT
                      </span>
                      <span className="text-muted-foreground/50">/</span>
                      <span className={currency === "USD" ? "text-accent-text font-bold" : "text-muted-foreground"}>
                        $ USD
                      </span>
                    </button>
                  </div>
                </div>

                {/* Contact info */}
                <div className="my-3 border-t border-border" />
                <div className="px-3 space-y-2">
                  <a href={`tel:${siteConfig.phone}`} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-accent-text">
                    <Phone className="h-3 w-3" />
                    {siteConfig.phone}
                  </a>
                  <a href={`mailto:${siteConfig.email}`} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-accent-text">
                    <Mail className="h-3 w-3" />
                    {siteConfig.email}
                  </a>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          {/* Center: Logo (rectangular, no text label) */}
          <Link href="/" aria-label="Home" className="absolute left-1/2 -translate-x-1/2">
            <div className="relative h-24 overflow-hidden aspect-[2/1]">
              <img
                src={logoUrl}
                alt="Al-Rakib .com"
                className="h-full w-full object-contain"
              />
            </div>
          </Link>

          {/* Right: Cart only */}
          <div className="flex items-center gap-1">
            {/* Cart — smaller on mobile, fits better with bigger logo */}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Cart"
              className="relative h-10 w-10 rounded-lg border border-accent/30 bg-accent text-accent-foreground hover:bg-accent/90"
              onClick={openCart}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/cart-icon.png"
                alt="Cart"
                className="size-7 object-contain"
              />
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-accent ring-2 ring-primary">
                  {totalItems > 99 ? "99+" : totalItems}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Site Header - Desktop/Mobile headers + CartDrawer.
 * TopBar (announcement) removed by request — language + currency
 * toggles are now in the dark nav row, and the main bar (logo +
 * search + cart) has a gold background.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full">
      <DesktopHeader />
      <MobileHeader />
      <CartDrawer />
    </header>
  );
}
