"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Home,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  Ruler,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { useCurrency } from "@/i18n/currency-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCart, useWishlist } from "@/lib/store";
import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";
import { calculateDiscount } from "@/lib/types";
import { siteConfig } from "@/lib/brand";
import { toast } from "sonner";
import { ImageZoomButton } from "@/components/ui/image-zoom";

interface ProductImage {
  id: string;
  url: string;
  alt_text: string | null;
  is_primary: boolean;
}

interface ProductSize {
  id: string;
  size: string;
  stock: number;
}

interface ProductColor {
  id: string;
  name: string;
  hex_value: string;
  stock: number;
}

interface ProductCategory {
  id: string;
  name: string;
  slug: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  short_description: string | null;
  fabric: string | null;
  fit: string | null;
  care: string | null;
  origin: string | null;
  weight: number | null;
  weight_unit: string | null;
  stock: number | null;
  price: number;
  discount_price: number | null;
  is_featured?: boolean;
  is_best_seller?: boolean;
  is_new_arrival?: boolean;
  is_flash_sale?: boolean;
  category?: ProductCategory | null;
  sizes: ProductSize[];
  colors: ProductColor[];
  specifications?: Array<{ key: string; value: string }> | null;
}

interface RelatedProduct {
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
  sizes?: { size: string; stock: number }[];
  colors?: { name: string; hex_value: string; stock?: number }[];
  images?: { url: string; is_primary: boolean }[];
  rating?: number;
  review_count?: number;
}

export function ProductDetailContent({
  product,
  images: dbImages,
  reviews,
  relatedProducts,
}: {
  product: Product;
  images: ProductImage[];
  reviews: any[];
  relatedProducts: RelatedProduct[];
}) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const { formatPrice } = useCurrency();
  const [selectedSize, setSelectedSize] = React.useState<string | null>(null);
  const [selectedColor, setSelectedColor] = React.useState<string | null>(null);
  const [quantity, setQuantity] = React.useState(1);
  const [selectedImageIdx, setSelectedImageIdx] = React.useState(0);
  const [attemptedSubmit, setAttemptedSubmit] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("description");

  const colorSectionRef = React.useRef<HTMLDivElement | null>(null);
  const sizeSectionRef = React.useRef<HTMLDivElement | null>(null);
  const tabsSectionRef = React.useRef<HTMLDivElement | null>(null);

  const addItem = useCart((s) => s.addItem);
  const closeCart = useCart((s) => s.closeCart);
  const toggleWishlist = useWishlist((s) => s.toggle);
  const hasInWishlist = useWishlist((s) => s.has(product.id));

  const discount = calculateDiscount(product.price, product.discount_price ?? null);
  const finalPrice = product.discount_price ?? product.price;
  const savings = discount > 0 ? product.price - finalPrice : 0;

  const hasSizes = product.sizes.length > 0;
  const hasColors = product.colors.length > 0;
  const hasVariants = hasSizes || hasColors;

  const isColorInStock = (color: ProductColor) =>
    color.stock === undefined || color.stock > 0;

  const hasAnySizeStock = !hasSizes || product.sizes.some((s) => s.stock > 0);
  const hasAnyColorStock = !hasColors || product.colors.some((c) => isColorInStock(c));
  const productLevelStock = product.stock ?? 0;

  // Whether the product itself has any purchasable stock at all.
  const productHasStock = hasVariants
    ? hasAnySizeStock && hasAnyColorStock
    : productLevelStock > 0;

  const selectedSizeData = product.sizes.find((s) => s.size === selectedSize);
  const selectedColorData = product.colors.find((c) => c.name === selectedColor);

  const missingSize = hasSizes && !selectedSize;
  const missingColor = hasColors && !selectedColor;
  const hasMissingSelection = missingSize || missingColor;

  // Whether the currently chosen options (if selected) are in stock.
  const selectedVariantInStock =
    (!selectedSizeData || selectedSizeData.stock > 0) &&
    (!selectedColorData || isColorInStock(selectedColorData));

  const isInStock = productHasStock && selectedVariantInStock;

  function getMissingSelectionMessage() {
    if (missingColor && missingSize) {
      return locale === "bn"
        ? "কার্টে যোগ বা অর্ডার করতে অনুগ্রহ করে কালার এবং সাইজ সিলেক্ট করুন"
        : "Please select a color and size before adding to cart or ordering";
    }
    if (missingColor) {
      return locale === "bn"
        ? "কার্টে যোগ বা অর্ডার করতে অনুগ্রহ করে একটি কালার সিলেক্ট করুন"
        : "Please select a color before adding to cart or ordering";
    }
    if (missingSize) {
      return locale === "bn"
        ? "কার্টে যোগ বা অর্ডার করতে অনুগ্রহ করে একটি সাইজ সিলেক্ট করুন"
        : "Please select a size before adding to cart or ordering";
    }
    return "";
  }

  const allImages = React.useMemo(() => {
    const urls: string[] = [];
    if (dbImages && dbImages.length > 0) {
      dbImages.forEach((img) => urls.push(img.url));
    } else if (product.colors && product.colors.length > 0) {
      product.colors.forEach((c) => {
        if (c.hex_value) urls.push(c.hex_value);
      });
    }
    return urls.length > 0 ? urls : ["placeholder"];
  }, [dbImages, product.colors]);

  const avgRating = React.useMemo(() => {
    if (!reviews || reviews.length === 0) return null;
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  function handlePrevImage() {
    setSelectedImageIdx((prev) => (prev === 0 ? allImages.length - 1 : prev - 1));
  }

  function handleNextImage() {
    setSelectedImageIdx((prev) => (prev === allImages.length - 1 ? 0 : prev + 1));
  }

  function handleAddToCart(): boolean {
    if (!isInStock) {
      toast.error(t("productDetail.outOfStock"));
      return false;
    }
    if (hasMissingSelection) {
      setAttemptedSubmit(true);
      const msg = getMissingSelectionMessage();
      toast.error(msg);
      const targetRef = missingColor ? colorSectionRef : sizeSectionRef;
      targetRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    setAttemptedSubmit(false);
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: allImages[0] !== "placeholder" ? allImages[0] : null,
        price: product.price,
        discountPrice: product.discount_price ?? null,
        sku: product.sku,
        selectedSize: selectedSize ?? null,
        selectedColor: selectedColor ?? null,
      },
      quantity
    );
    toast.success(t("productDetail.addedToCart").replace("{name}", product.name));
    return true;
  }

  function handleBuyNow() {
    if (!handleAddToCart()) return;
    closeCart();
    router.push("/checkout");
  }

  function handleWishlist() {
    toggleWishlist(product.id);
    toast.success(
      hasInWishlist
        ? t("productDetail.removedFromWishlist")
        : t("productDetail.addedToWishlist")
    );
  }

  function handleShare() {
    if (navigator.share) {
      navigator.share({ title: product.name, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success(t("productDetail.shareLinkCopied"));
    }
  }

  function jumpToReviews() {
    setActiveTab("reviews");
    tabsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // WhatsApp direct order link with prefilled product details
  const waDigits = (siteConfig.whatsapp || siteConfig.phone).replace(/[^0-9]/g, "");
  const waMessage = [
    `Assalamu Alaikum! I want to order:`,
    `Product: ${product.name}`,
    `SKU: ${product.sku}`,
    `Price: ${formatPrice(finalPrice)}`,
    selectedColor ? `Color: ${selectedColor}` : null,
    selectedSize ? `Size: ${selectedSize}` : null,
    `Qty: ${quantity}`,
    `Link: ${siteConfig.url}/product/${product.slug}`,
  ]
    .filter(Boolean)
    .join("\n");
  const waOrderHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(waMessage)}`;

  const customSpecs: Array<{ key: string; value: string }> = React.useMemo(() => {
    if (!product.specifications) return [];
    if (Array.isArray(product.specifications)) return product.specifications;
    try {
      const parsed = JSON.parse(product.specifications as any);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [product.specifications]);

  const quickHighlights = [
    product.fabric ? { label: t("productDetail.fabric"), value: product.fabric } : null,
    product.fit ? { label: t("productDetail.fit"), value: product.fit } : null,
    product.origin ? { label: t("productDetail.origin"), value: product.origin } : null,
    product.weight != null
      ? {
          label: locale === "bn" ? "ওজন" : "Weight",
          value: product.weight_unit === "g" ? `${product.weight} g` : `${product.weight} kg`,
        }
      : null,
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  const activeImg = allImages[selectedImageIdx] || "placeholder";
  const isColorPlaceholder = activeImg !== "placeholder" && activeImg.startsWith("#");
  const isRealImage = activeImg !== "placeholder" && !isColorPlaceholder;

  return (
    <div className="bg-muted/25 pb-24 md:pb-12">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        {/* ===== Sleek Breadcrumb ===== */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:mb-5"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-card hover:text-foreground"
          >
            <Home className="h-3.5 w-3.5" />
            <span>{t("common.home")}</span>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />
          <Link
            href="/shop"
            className="rounded-md px-1.5 py-1 transition-colors hover:bg-card hover:text-foreground"
          >
            {t("common.shop")}
          </Link>
          {product.category && (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />
              <Link
                href={`/shop/${product.category.slug}`}
                className="rounded-md px-1.5 py-1 transition-colors hover:bg-card hover:text-foreground"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />
          <span className="line-clamp-1 font-medium text-foreground">{product.name}</span>
        </nav>

        {/* ===== Main Elevated Product Showcase Card ===== */}
        <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12 lg:gap-10">
            {/* ===== LEFT: Compact Studio Image Gallery (5 cols, sticky) ===== */}
            <div className="lg:sticky lg:top-28 lg:col-span-5">
              <div className="mx-auto max-w-[440px]">
                {/* Main Square Framed Image */}
                <div className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-border/60 bg-white shadow-xs">
                  {isColorPlaceholder ? (
                    <div className="absolute inset-0" style={{ backgroundColor: activeImg }} />
                  ) : isRealImage ? (
                    <img
                      src={activeImg}
                      alt={product.name}
                      className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-muted/40">
                      <span className="font-serif text-6xl font-light text-muted-foreground/25">
                        AL-RAKIB
                      </span>
                    </div>
                  )}

                  {/* Top-left floating badges */}
                  <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
                    {discount > 0 && (
                      <Badge className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-sm">
                        -{discount}% OFF
                      </Badge>
                    )}
                    {product.is_best_seller && (
                      <Badge className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-foreground shadow-sm">
                        {t("productDetail.bestsellerBadge")}
                      </Badge>
                    )}
                    {product.is_new_arrival && (
                      <Badge className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-sm">
                        {t("productDetail.newBadge")}
                      </Badge>
                    )}
                  </div>

                  {/* Prev / Next arrows when multiple images exist */}
                  {allImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={handlePrevImage}
                        aria-label="Previous image"
                        className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/60 bg-white/90 text-foreground shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:bg-primary hover:text-accent sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <ChevronLeft className="h-4.5 w-4.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextImage}
                        aria-label="Next image"
                        className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/60 bg-white/90 text-foreground shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:bg-primary hover:text-accent sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <ChevronRight className="h-4.5 w-4.5" />
                      </button>
                    </>
                  )}

                  {/* Image counter pill (bottom left) */}
                  {allImages.length > 1 && (
                    <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-primary/80 px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground backdrop-blur-xs">
                      {selectedImageIdx + 1} / {allImages.length}
                    </div>
                  )}

                  {/* Zoom trigger (bottom right — always softly visible) */}
                  {isRealImage && (
                    <ImageZoomButton
                      src={activeImg}
                      alt={product.name}
                      className="absolute bottom-3 right-3 opacity-85 group-hover:opacity-100"
                    />
                  )}
                </div>

                {/* Horizontal Thumbnail Strip below main image */}
                {allImages.length > 1 && (
                  <div className="mt-3 flex items-center gap-2.5 overflow-x-auto pb-1">
                    {allImages.map((img, idx) => {
                      const active = selectedImageIdx === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedImageIdx(idx)}
                          aria-label={`View image ${idx + 1}`}
                          className={cn(
                            "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition-all",
                            active
                              ? "border-primary ring-2 ring-accent/60 shadow-xs"
                              : "border-border/70 opacity-75 hover:border-accent hover:opacity-100"
                          )}
                        >
                          {img !== "placeholder" && img.startsWith("#") ? (
                            <div className="h-full w-full" style={{ backgroundColor: img }} />
                          ) : img !== "placeholder" ? (
                            <img
                              src={img}
                              alt={`${product.name} ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-muted">
                              <span className="text-[10px] text-muted-foreground">IMG</span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* ===== RIGHT: Product Details & High-Conversion Buy Box (7 cols) ===== */}
            <div className="flex flex-col lg:col-span-7">
              {/* Top Meta Row: Category + Stock Status + Wishlist & Share */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {product.category && (
                    <Link
                      href={`/shop/${product.category.slug}`}
                      className="inline-flex items-center gap-1 rounded-full bg-primary/8 px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <Sparkles className="h-3 w-3 text-accent-text" />
                      {product.category.name}
                    </Link>
                  )}
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                      isInStock
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                        : "bg-red-50 text-red-600 ring-1 ring-red-200/80"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isInStock ? "bg-emerald-500" : "bg-red-500"
                      )}
                    />
                    {isInStock
                      ? locale === "bn"
                        ? "স্টকে আছে"
                        : "In Stock"
                      : locale === "bn"
                        ? "স্টক শেষ"
                        : "Out of Stock"}
                  </span>
                </div>

                {/* Compact Wishlist + Share Icons */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleWishlist}
                    aria-label="Add to wishlist"
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full border transition-all",
                      hasInWishlist
                        ? "border-red-300 bg-red-50 text-red-500"
                        : "border-border bg-background text-muted-foreground hover:border-accent hover:text-foreground"
                    )}
                  >
                    <Heart className={cn("h-4 w-4", hasInWishlist && "fill-red-500")} />
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share product"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-all hover:border-accent hover:text-foreground"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Product Title */}
              <h1 className="mt-3 text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl lg:text-[26px]">
                {product.name}
              </h1>

              {/* SKU + Rating Row */}
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="rounded bg-muted/80 px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide text-foreground/80">
                  {t("products.sku")}: {product.sku}
                </span>
                <span className="h-3 w-px bg-border" />
                <button
                  type="button"
                  onClick={jumpToReviews}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
                >
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={cn(
                          "h-3.5 w-3.5",
                          reviews.length > 0
                            ? "fill-accent text-accent-text"
                            : "fill-accent/35 text-accent-text/50"
                        )}
                      />
                    ))}
                  </div>
                  <span className="font-semibold text-foreground">{avgRating ?? "New"}</span>
                  <span>
                    ({reviews.length} {locale === "bn" ? "রিভিউ" : "reviews"})
                  </span>
                </button>
              </div>

              {/* Standout Price Panel */}
              <div className="mt-4 rounded-2xl border border-accent/35 bg-gradient-to-r from-accent/12 via-accent/5 to-transparent p-4">
                <div className="flex flex-wrap items-baseline gap-2.5 sm:gap-3">
                  <span className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                    {formatPrice(finalPrice)}
                  </span>
                  {product.discount_price && (
                    <span className="text-base font-medium text-muted-foreground line-through sm:text-lg">
                      {formatPrice(product.price)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white shadow-xs">
                      {t("productDetail.saveAmount")} {formatPrice(savings)}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  {locale === "bn"
                    ? "ক্যাশ অন ডেলিভারি সুবিধা · সারা বাংলাদেশে দ্রুত হোম ডেলিভারি"
                    : "Cash on Delivery available · Fast nationwide home delivery"}
                </p>
              </div>

              {/* Short Description */}
              {product.short_description && (
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {product.short_description}
                </p>
              )}

              {/* Quick Spec Chips (Fabric / Fit / Origin / Weight) */}
              {quickHighlights.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {quickHighlights.map((item) => (
                    <span
                      key={item.label}
                      className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-muted/40 px-2.5 py-1 text-xs"
                    >
                      <span className="text-muted-foreground">{item.label}:</span>
                      <span className="font-semibold text-foreground">{item.value}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Variant Selectors */}
              {(hasColors || hasSizes) && (
                <div className="mt-5 space-y-4 border-t border-border/60 pt-4">
                  {/* Color Selector */}
                  {hasColors && (
                    <div
                      ref={colorSectionRef}
                      className={cn(
                        "rounded-xl transition-colors",
                        attemptedSubmit &&
                          missingColor &&
                          "border border-red-400 bg-red-50/70 p-3"
                      )}
                    >
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="text-sm font-semibold text-foreground">
                          {t("productDetail.color")}:{" "}
                          <span
                            className={cn(
                              "font-bold",
                              selectedColor
                                ? "text-foreground"
                                : attemptedSubmit && missingColor
                                  ? "text-red-600"
                                  : "text-muted-foreground font-normal"
                            )}
                          >
                            {selectedColor ?? t("productDetail.selectPlaceholder")}
                          </span>
                        </span>
                        {attemptedSubmit && missingColor && (
                          <span className="text-xs font-semibold text-red-600">
                            {locale === "bn" ? "* সিলেক্ট করুন" : "* Required"}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {product.colors.map((color) => {
                          const inStock = isColorInStock(color);
                          const isSelected = selectedColor === color.name;
                          return (
                            <button
                              key={color.id}
                              type="button"
                              disabled={!inStock}
                              onClick={() => setSelectedColor(color.name)}
                              title={
                                inStock
                                  ? color.name
                                  : `${color.name} (${t("productDetail.outOfStock")})`
                              }
                              className={cn(
                                "group inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-all",
                                !inStock &&
                                  "cursor-not-allowed border-border bg-muted/50 opacity-45 line-through",
                                inStock && isSelected
                                  ? "border-primary bg-primary text-accent shadow-xs ring-2 ring-accent/50"
                                  : inStock &&
                                      "border-border bg-background text-foreground hover:border-primary/60"
                              )}
                            >
                              <span
                                className="flex h-4.5 w-4.5 items-center justify-center rounded-full border border-black/15 shadow-inner"
                                style={{ backgroundColor: color.hex_value }}
                              >
                                {isSelected && (
                                  <Check className="h-3 w-3 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
                                )}
                              </span>
                              <span>{color.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Size Selector */}
                  {hasSizes && (
                    <div
                      ref={sizeSectionRef}
                      className={cn(
                        "rounded-xl transition-colors",
                        attemptedSubmit &&
                          missingSize &&
                          "border border-red-400 bg-red-50/70 p-3"
                      )}
                    >
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {t("productDetail.size")}:{" "}
                          <span
                            className={cn(
                              "font-bold",
                              selectedSize
                                ? "text-foreground"
                                : attemptedSubmit && missingSize
                                  ? "text-red-600"
                                  : "text-muted-foreground font-normal"
                            )}
                          >
                            {selectedSize ?? t("productDetail.selectPlaceholder")}
                          </span>
                        </span>
                        <div className="flex items-center gap-3">
                          {attemptedSubmit && missingSize && (
                            <span className="text-xs font-semibold text-red-600">
                              {locale === "bn" ? "* সিলেক্ট করুন" : "* Required"}
                            </span>
                          )}
                          <Link
                            href="/size-guide"
                            className="inline-flex items-center gap-1 text-xs font-medium text-accent-text hover:underline"
                          >
                            <Ruler className="h-3.5 w-3.5" />
                            {t("productDetail.sizeGuide")}
                          </Link>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {product.sizes.map((size) => {
                          const outOfStock = size.stock === 0;
                          const isSelected = selectedSize === size.size && !outOfStock;
                          return (
                            <button
                              key={size.id}
                              type="button"
                              onClick={() => setSelectedSize(size.size)}
                              disabled={outOfStock}
                              className={cn(
                                "relative flex h-10 min-w-12 items-center justify-center rounded-xl border px-3.5 text-sm font-semibold transition-all",
                                outOfStock &&
                                  "cursor-not-allowed border-border bg-muted text-muted-foreground/50 line-through",
                                isSelected &&
                                  "border-primary bg-primary text-accent shadow-sm ring-2 ring-accent/40",
                                !isSelected &&
                                  !outOfStock &&
                                  "border-border bg-background text-foreground hover:border-primary hover:bg-muted/40"
                              )}
                            >
                              {size.size}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Clear Missing Selection Hint/Alert */}
              {isInStock && hasMissingSelection && (
                <div
                  role="alert"
                  className={cn(
                    "mt-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium sm:text-sm",
                    attemptedSubmit
                      ? "border-red-300 bg-red-50 text-red-700"
                      : "border-amber-300 bg-amber-50/90 text-amber-900"
                  )}
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{getMissingSelectionMessage()}</span>
                </div>
              )}

              {/* Primary CTA Row: Compact Quantity + Equal-Width Large Buy Now & Add to Cart */}
              <div className="mt-5 space-y-2.5 border-t border-border/60 pt-5">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
                  {/* Compact Quantity Stepper */}
                  <div className="flex h-[54px] w-28 shrink-0 items-center justify-between rounded-xl border border-border bg-background px-1 sm:w-24">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="flex h-8 w-7 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted disabled:opacity-35"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-6 text-center text-sm font-bold text-foreground">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(quantity + 1)}
                      aria-label="Increase quantity"
                      className="flex h-8 w-7 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Equal-Width Larger Primary Action Buttons */}
                  <div className="grid flex-1 grid-cols-2 gap-2.5">
                    {/* Buy Now — Signature Gold Primary Conversion CTA */}
                    <Button
                      size="lg"
                      className={cn(
                        "h-[54px] w-full rounded-xl bg-accent px-4 text-sm font-bold text-accent-foreground shadow-sm transition-all hover:bg-accent/90 sm:text-base",
                        isInStock && hasMissingSelection && "opacity-85"
                      )}
                      onClick={handleBuyNow}
                      disabled={!isInStock}
                    >
                      <Zap className="mr-2 h-4.5 w-4.5 shrink-0 fill-current" />
                      <span className="truncate">
                        {isInStock
                          ? t("productDetail.buyNow")
                          : t("productDetail.outOfStock")}
                      </span>
                    </Button>

                    {/* Add to Cart — Matching Equal-Width Sleek Charcoal CTA */}
                    <Button
                      size="lg"
                      className={cn(
                        "h-[54px] w-full rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 sm:text-base",
                        isInStock && hasMissingSelection && "opacity-85"
                      )}
                      onClick={handleAddToCart}
                      disabled={!isInStock}
                    >
                      <ShoppingBag className="mr-2 h-4.5 w-4.5 shrink-0" />
                      <span className="truncate">{t("productDetail.addToCart")}</span>
                    </Button>
                  </div>
                </div>

                {/* Secondary Instant Order Row: WhatsApp + Hotline Call */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <a
                    href={waOrderHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#1ebe5d] sm:text-sm"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {locale === "bn" ? "হোয়াটসঅ্যাপে অর্ডার করুন" : "Order on WhatsApp"}
                  </a>
                  <a
                    href={`tel:${siteConfig.phone}`}
                    className="flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-muted/40 px-4 text-xs font-bold text-foreground transition-all hover:border-primary hover:bg-muted sm:text-sm"
                  >
                    <Phone className="h-4 w-4 text-accent-text" />
                    {locale === "bn" ? `কল করুন: ${siteConfig.phone}` : `Call: ${siteConfig.phone}`}
                  </a>
                </div>
              </div>

              {/* Refined 2x2 Delivery & Service Guarantee Grid */}
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3 transition-colors hover:border-primary/30 hover:bg-muted/40">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-accent shadow-2xs">
                      <Truck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold leading-tight text-foreground">
                        {locale === "bn" ? "ঢাকার ভেতরে" : "Inside Dhaka"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {locale === "bn" ? "১–২ দিনে হোম ডেলিভারি" : "1–2 days delivery"}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-accent px-2.5 py-1 text-xs font-extrabold text-accent-foreground">
                    ৳70
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3 transition-colors hover:border-primary/30 hover:bg-muted/40">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-accent shadow-2xs">
                      <Truck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold leading-tight text-foreground">
                        {locale === "bn" ? "ঢাকার বাইরে" : "Outside Dhaka"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {locale === "bn" ? "২–৪ দিনে সারা দেশে" : "2–4 days nationwide"}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-extrabold text-foreground">
                    ৳120
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3 transition-colors hover:border-primary/30 hover:bg-muted/40">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-2xs">
                      <Banknote className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold leading-tight text-foreground">
                        {locale === "bn" ? "ক্যাশ অন ডেলিভারি" : "Cash on Delivery"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {locale === "bn" ? "পণ্য দেখে টাকা দিন" : "Pay when you receive"}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-1 text-[11px] font-bold text-emerald-700">
                    {locale === "bn" ? "নিরাপদ" : "100% Safe"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3 transition-colors hover:border-primary/30 hover:bg-muted/40">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-accent shadow-2xs">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold leading-tight text-foreground">
                        {locale === "bn" ? "সহজ এক্সচেঞ্জ" : "Easy Exchange"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {locale === "bn" ? "১০০% মান যাচাইকৃত" : "Quality guaranteed"}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-primary/10 px-2 py-1 text-[11px] font-bold text-foreground">
                    {locale === "bn" ? "৭ দিন" : "7 Days"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ===== Structured Product Details Tabs Card ===== */}
        <div
          ref={tabsSectionRef}
          className="mt-7 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs"
        >
          <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-0">
            <div className="border-b border-border/70 bg-muted/35 px-4 pt-3 sm:px-6">
              <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto bg-transparent p-0">
                <TabsTrigger
                  value="description"
                  className="flex-none rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-2.5 text-xs font-semibold text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-none sm:text-sm"
                >
                  {t("productDetail.description")}
                </TabsTrigger>
                <TabsTrigger
                  value="specifications"
                  className="flex-none rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-2.5 text-xs font-semibold text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-none sm:text-sm"
                >
                  {t("productDetail.specifications")}
                </TabsTrigger>
                <TabsTrigger
                  value="shipping"
                  className="flex-none rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-2.5 text-xs font-semibold text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-none sm:text-sm"
                >
                  {t("productDetail.shippingReturns")}
                </TabsTrigger>
                <TabsTrigger
                  value="reviews"
                  className="flex-none rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-2.5 text-xs font-semibold text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-none sm:text-sm"
                >
                  {t("productDetail.reviews")} ({reviews.length})
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Description */}
            <TabsContent value="description" className="p-5 sm:p-6">
              {product.description ? (
                <div className="prose-sm max-w-none whitespace-pre-line text-sm leading-7 text-muted-foreground">
                  {product.description}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {product.short_description || product.name}
                </p>
              )}
              {product.care && (
                <div className="mt-5 rounded-xl border border-accent/30 bg-accent/8 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    {t("productDetail.careInstructions")}
                  </h4>
                  <p className="mt-1 text-sm text-muted-foreground">{product.care}</p>
                </div>
              )}
            </TabsContent>

            {/* Specifications */}
            <TabsContent value="specifications" className="p-5 sm:p-6">
              <div className="overflow-hidden rounded-xl border border-border/80">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-border/70">
                    {product.category && (
                      <tr>
                        <td className="w-2/5 bg-muted/40 px-4 py-3 font-semibold text-foreground sm:w-1/3">
                          {locale === "bn" ? "ক্যাটাগরি" : "Category"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{product.category.name}</td>
                      </tr>
                    )}
                    {product.fabric && (
                      <tr>
                        <td className="w-2/5 bg-muted/40 px-4 py-3 font-semibold text-foreground sm:w-1/3">
                          {t("productDetail.fabric")}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{product.fabric}</td>
                      </tr>
                    )}
                    {product.fit && (
                      <tr>
                        <td className="w-2/5 bg-muted/40 px-4 py-3 font-semibold text-foreground sm:w-1/3">
                          {t("productDetail.fit")}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{product.fit}</td>
                      </tr>
                    )}
                    {product.care && (
                      <tr>
                        <td className="w-2/5 bg-muted/40 px-4 py-3 font-semibold text-foreground sm:w-1/3">
                          {t("productDetail.care")}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{product.care}</td>
                      </tr>
                    )}
                    {product.origin && (
                      <tr>
                        <td className="w-2/5 bg-muted/40 px-4 py-3 font-semibold text-foreground sm:w-1/3">
                          {t("productDetail.origin")}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{product.origin}</td>
                      </tr>
                    )}
                    {product.weight != null && (
                      <tr>
                        <td className="w-2/5 bg-muted/40 px-4 py-3 font-semibold text-foreground sm:w-1/3">
                          {locale === "bn" ? "ওজন" : "Weight"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {product.weight_unit === "g"
                            ? `${product.weight} g`
                            : `${product.weight} kg`}
                        </td>
                      </tr>
                    )}
                    {customSpecs.map((spec, idx) => (
                      <tr key={idx}>
                        <td className="w-2/5 bg-muted/40 px-4 py-3 font-semibold text-foreground sm:w-1/3">
                          {spec.key}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{spec.value}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="w-2/5 bg-muted/40 px-4 py-3 font-semibold text-foreground sm:w-1/3">
                        {t("products.sku")}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {product.sku}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </TabsContent>

            {/* Shipping & Returns */}
            <TabsContent value="shipping" className="p-5 sm:p-6">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
                  <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-text">
                    <Truck className="h-5 w-5" />
                  </div>
                  <h4 className="mb-1 text-sm font-bold text-foreground">
                    {t("productDetail.shippingInfo")}
                  </h4>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("productDetail.shippingDesc")}
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
                  <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-text">
                    <RefreshCw className="h-5 w-5" />
                  </div>
                  <h4 className="mb-1 text-sm font-bold text-foreground">
                    {t("productDetail.returnsInfo")}
                  </h4>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("productDetail.returnsDesc")}
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
                  <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-text">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h4 className="mb-1 text-sm font-bold text-foreground">
                    {t("productDetail.paymentOptions")}
                  </h4>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("productDetail.paymentDesc")}
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* Reviews */}
            <TabsContent value="reviews" className="p-5 sm:p-6">
              {reviews.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-8 text-center">
                  <Star className="mx-auto mb-2 h-7 w-7 text-accent-text/40" />
                  <p className="text-sm font-semibold text-foreground">
                    {t("productDetail.noReviews")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("productDetail.beFirst")}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review) => (
                    <div
                      key={review.id}
                      className="rounded-xl border border-border/70 bg-muted/20 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-accent">
                            {review.user?.name?.[0] || t("productDetail.anonymous")[0]}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-foreground">
                              {review.user?.name || t("productDetail.anonymous")}
                            </div>
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, idx) => (
                                <Star
                                  key={idx}
                                  className={cn(
                                    "h-3 w-3",
                                    idx < review.rating
                                      ? "fill-accent text-accent-text"
                                      : "text-muted-foreground/30"
                                  )}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {review.title && (
                        <h4 className="mt-2.5 text-sm font-semibold text-foreground">
                          {review.title}
                        </h4>
                      )}
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {review.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <ReviewForm productId={product.id} />
            </TabsContent>
          </Tabs>
        </div>

        {/* ===== Related Products ===== */}
        {relatedProducts.length > 0 && (
          <section className="mt-10">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-accent-text">
                  {locale === "bn" ? "আপনার পছন্দ হতে পারে" : "Recommended For You"}
                </p>
                <h2 className="mt-0.5 text-lg font-bold tracking-tight text-foreground sm:text-2xl">
                  {t("productDetail.relatedProducts")}
                </h2>
              </div>
              <Link
                href={product.category ? `/shop/${product.category.slug}` : "/shop"}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-accent"
              >
                {locale === "bn" ? "সব দেখুন" : "View All"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:gap-5">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  images={rel.images?.map((img) => img.url) || []}
                  colors={rel.colors}
                  rating={rel.rating}
                  reviewCount={rel.review_count}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ===== Sticky Mobile Bottom Order Bar ===== */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-3 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <div className="min-w-0 shrink-0">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              {locale === "bn" ? "মূল্য" : "Price"}
            </p>
            <p className="text-base font-extrabold leading-tight text-foreground">
              {formatPrice(finalPrice)}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-10 shrink-0 rounded-xl border-primary px-3 text-xs font-bold"
            onClick={handleAddToCart}
            disabled={!isInStock}
          >
            <ShoppingBag className="mr-1.5 h-4 w-4" />
            {locale === "bn" ? "কার্ট" : "Cart"}
          </Button>
          <Button
            size="sm"
            className="h-10 flex-1 rounded-xl bg-accent text-xs font-bold text-accent-foreground hover:bg-accent/90"
            onClick={handleBuyNow}
            disabled={!isInStock}
          >
            <Zap className="mr-1.5 h-4 w-4 fill-current" />
            {isInStock
              ? t("productDetail.buyNow")
              : t("productDetail.outOfStock")}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Review submission form — shown in Reviews tab.
 * Customer fills name, phone (optional), rating, title, content.
 * Review is saved as PENDING — admin must approve before it shows.
 */
function ReviewForm({ productId }: { productId: string }) {
  const [showForm, setShowForm] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    phone: "",
    rating: 5,
    title: "",
    content: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, ...form }),
      });
      const data = await res.json();
      if (data.success) {
        setSubmitted(true);
        setForm({ name: "", phone: "", rating: 5, title: "", content: "" });
      } else {
        toast.error(data.error || "Failed to submit review");
      }
    } catch {
      toast.error("Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
        <p className="text-sm font-semibold text-emerald-700">
          ✓ Review submitted successfully!
        </p>
        <p className="mt-1 text-xs text-emerald-600">
          Your review will appear here after admin approval.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setShowForm(false);
          }}
          className="mt-2 text-xs font-medium text-emerald-700 hover:underline"
        >
          Close
        </button>
      </div>
    );
  }

  if (!showForm) {
    return (
      <div className="mt-5 border-t border-border/70 pt-4">
        <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(true)}>
          Write a Review
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 space-y-3 rounded-xl border border-border/70 bg-muted/25 p-4"
    >
      <h4 className="text-sm font-bold text-foreground">Write a Review</h4>

      {/* Rating */}
      <div className="space-y-1">
        <label className="text-xs font-medium">Rating *</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setForm({ ...form, rating: n })}
            >
              <Star
                className={cn(
                  "h-6 w-6 transition-colors",
                  n <= form.rating
                    ? "fill-accent text-accent-text"
                    : "text-muted-foreground/30 hover:text-accent-text"
                )}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Name + Phone */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium">Your Name *</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Your full name"
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium">Phone (optional)</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="01XXX-XXXXXX"
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </div>
      </div>

      {/* Title */}
      <div className="space-y-1">
        <label className="text-xs font-medium">Title (optional)</label>
        <input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Great quality product!"
          className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
        />
      </div>

      {/* Content */}
      <div className="space-y-1">
        <label className="text-xs font-medium">Review (optional)</label>
        <textarea
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          rows={3}
          placeholder="Share your experience..."
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button type="submit" size="sm" className="rounded-lg" disabled={submitting || !form.name.trim()}>
          {submitting ? "Submitting..." : "Submit Review"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="rounded-lg"
          onClick={() => setShowForm(false)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
