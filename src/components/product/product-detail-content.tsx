"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Heart,
  ShoppingBag,
  Star,
  Truck,
  RefreshCw,
  ShieldCheck,
  Minus,
  Plus,
  ChevronRight,
  Share2,
  Home,
  Package,
} from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { useCurrency } from "@/i18n/currency-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCart, useWishlist } from "@/lib/store";
import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";
import { calculateDiscount } from "@/lib/types";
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

  const colorSectionRef = React.useRef<HTMLDivElement | null>(null);
  const sizeSectionRef = React.useRef<HTMLDivElement | null>(null);

  const addItem = useCart((s) => s.addItem);
  const closeCart = useCart((s) => s.closeCart);
  const toggleWishlist = useWishlist((s) => s.toggle);
  const hasInWishlist = useWishlist((s) => s.has(product.id));

  const discount = calculateDiscount(product.price, product.discount_price ?? null);
  const finalPrice = product.discount_price ?? product.price;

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
    toast.success(hasInWishlist ? t("productDetail.removedFromWishlist") : t("productDetail.addedToWishlist"));
  }

  function handleShare() {
    if (navigator.share) {
      navigator.share({ title: product.name, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success(t("productDetail.shareLinkCopied"));
    }
  }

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

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
      {/* ===== Premium Breadcrumb ===== */}
      <nav className="mb-5 flex flex-wrap items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-2.5 text-xs sm:px-4">
        <Link href="/" className="flex shrink-0 items-center gap-1 text-muted-foreground transition-colors hover:text-accent-text">
          <Home className="h-3 w-3" />
          <span className="hidden sm:inline">{t("common.home")}</span>
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground/40" />
        <Link href="/shop" className="shrink-0 text-muted-foreground transition-colors hover:text-accent-text">
          {t("common.shop")}
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground/40" />
        <span className="flex min-w-0 items-center gap-1 font-medium text-foreground">
          <Package className="h-3 w-3 shrink-0 text-accent-text" />
          <span className="line-clamp-1">{product.name}</span>
        </span>
      </nav>

      {/* ===== Main Layout ===== */}
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        {/* ===== LEFT: Image Gallery ===== */}
        <div className="flex gap-2 sm:gap-3">
          {/* Thumbnails — vertical on desktop, horizontal scroll on mobile */}
          {allImages.length > 1 && (
            <div className="flex shrink-0 gap-2 overflow-x-auto md:flex-col md:overflow-visible">
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIdx(idx)}
                  className={cn(
                    "relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all sm:h-16 sm:w-16",
                    selectedImageIdx === idx
                      ? "border-accent ring-1 ring-accent/20"
                      : "border-border hover:border-accent/50"
                  )}
                >
                  {img !== "placeholder" && img.startsWith("#") ? (
                    <div className="h-full w-full" style={{ backgroundColor: img }} />
                  ) : img !== "placeholder" ? (
                    <img src={img} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-muted">
                      <span className="font-serif text-[10px] font-light text-muted-foreground/40">RPH</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Main image */}
          <div className="group relative aspect-[4/5] flex-1 overflow-hidden rounded-xl border border-border/60 bg-muted">
            {allImages[selectedImageIdx] !== "placeholder" && allImages[selectedImageIdx].startsWith("#") ? (
              <div className="absolute inset-0" style={{ backgroundColor: allImages[selectedImageIdx] }} />
            ) : allImages[selectedImageIdx] !== "placeholder" ? (
              <img
                src={allImages[selectedImageIdx]}
                alt={product.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-serif text-7xl font-light text-muted-foreground/20">RPH</span>
              </div>
            )}

            {/* Badges */}
            <div className="absolute left-3 top-3 flex flex-col gap-1.5">
              {product.is_new_arrival && (
                <Badge className="bg-primary px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-primary-foreground shadow-sm">
                  {t("productDetail.newBadge")}
                </Badge>
              )}
              {product.is_best_seller && (
                <Badge className="bg-accent px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-accent-foreground shadow-sm">
                  {t("productDetail.bestsellerBadge")}
                </Badge>
              )}
              {discount > 0 && (
                <Badge className="bg-red-500 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white shadow-sm">
                  -{discount}%
                </Badge>
              )}
            </div>

            {/* Zoom button — bottom right, appears on hover.
                Opens a full-screen modal where the image can be zoomed/panned. */}
            {allImages[selectedImageIdx] !== "placeholder" && !allImages[selectedImageIdx].startsWith("#") && (
              <ImageZoomButton
                src={allImages[selectedImageIdx]}
                alt={product.name}
                className="absolute bottom-3 right-3"
              />
            )}
          </div>
        </div>

        {/* ===== RIGHT: Product Info ===== */}
        <div className="flex flex-col">
          {/* Featured label */}
          {product.is_featured && (
            <span className="mb-1.5 text-xs font-bold uppercase tracking-wider text-accent-text">
              {t("productDetail.featuredProduct")}
            </span>
          )}

          {/* Title */}
          <h1 className="text-xl font-bold leading-tight tracking-tight md:text-2xl lg:text-3xl">
            {product.name}
          </h1>

          {/* SKU + Rating row — wrap on mobile */}
          <div className="mt-2 flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              {t("products.sku")}: {product.sku}
            </span>
            <span className="hidden h-3 w-px bg-border sm:block" />
            <div className="flex items-center gap-1">
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="h-3.5 w-3.5 fill-accent text-accent-text" />
                ))}
              </div>
              <span className="text-xs font-medium">{reviews.length > 0 ? "5.0" : "—"}</span>
              <span className="text-xs text-muted-foreground">({reviews.length})</span>
            </div>
          </div>

          {/* Price card */}
          <div className="mt-4 rounded-xl border border-border/60 bg-muted/30 p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <span className="text-2xl font-bold text-foreground md:text-3xl">
                {formatPrice(finalPrice)}
              </span>
              {product.discount_price && (
                <span className="text-lg text-muted-foreground line-through">
                  {formatPrice(product.price)}
                </span>
              )}
              {discount > 0 && (
                <span className="ml-auto rounded-lg bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
                  {t("productDetail.saveAmount")} {formatPrice(product.price - finalPrice)}
                </span>
              )}
            </div>
          </div>

          {/* Short description */}
          {product.short_description && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {product.short_description}
            </p>
          )}

          <Separator className="my-4" />

          {/* Color selection */}
          {product.colors.length > 0 && (
            <div
              ref={colorSectionRef}
              className={cn(
                "mb-4 rounded-lg transition-colors",
                attemptedSubmit && missingColor && "border border-red-400 bg-red-50/70 p-3"
              )}
            >
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-sm font-medium">
                  {t("productDetail.color")}:{" "}
                  <span
                    className={cn(
                      selectedColor
                        ? "text-accent-text font-semibold"
                        : attemptedSubmit && missingColor
                        ? "text-red-600 font-semibold"
                        : "text-accent-text"
                    )}
                  >
                    {selectedColor ?? t("productDetail.selectPlaceholder")}
                  </span>
                </label>
                {attemptedSubmit && missingColor && (
                  <span className="text-xs font-semibold text-red-600">
                    {locale === "bn" ? "* সিলেক্ট করুন" : "* Required"}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => {
                  const inStock = isColorInStock(color);
                  return (
                    <button
                      key={color.id}
                      type="button"
                      disabled={!inStock}
                      onClick={() => setSelectedColor(color.name)}
                      className={cn(
                        "relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all",
                        !inStock && "cursor-not-allowed border-border opacity-40",
                        inStock && selectedColor === color.name
                          ? "border-accent ring-2 ring-accent/20"
                          : inStock && "border-border hover:border-accent/50"
                      )}
                      title={
                        inStock
                          ? color.name
                          : `${color.name} (${t("productDetail.outOfStock")})`
                      }
                    >
                      <span className="h-6 w-6 rounded-full" style={{ backgroundColor: color.hex_value }} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size selection */}
          {product.sizes.length > 0 && (
            <div
              ref={sizeSectionRef}
              className={cn(
                "mb-4 rounded-lg transition-colors",
                attemptedSubmit && missingSize && "border border-red-400 bg-red-50/70 p-3"
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="text-sm font-medium">
                  {t("productDetail.size")}:{" "}
                  <span
                    className={cn(
                      selectedSize
                        ? "text-accent-text font-semibold"
                        : attemptedSubmit && missingSize
                        ? "text-red-600 font-semibold"
                        : "text-accent-text"
                    )}
                  >
                    {selectedSize ?? t("productDetail.selectPlaceholder")}
                  </span>
                </label>
                <div className="flex items-center gap-3">
                  {attemptedSubmit && missingSize && (
                    <span className="text-xs font-semibold text-red-600">
                      {locale === "bn" ? "* সিলেক্ট করুন" : "* Required"}
                    </span>
                  )}
                  <Link href="/size-guide" className="text-xs text-accent-text hover:underline">
                    {t("productDetail.sizeGuide")}
                  </Link>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => setSelectedSize(size.size)}
                    disabled={size.stock === 0}
                    className={cn(
                      "relative flex h-10 min-w-10 items-center justify-center rounded-lg border px-3 text-sm font-medium transition-all",
                      size.stock === 0 && "cursor-not-allowed border-border bg-muted text-muted-foreground/50 line-through",
                      selectedSize === size.size && size.stock > 0 && "border-accent bg-accent/10 text-accent-text",
                      selectedSize !== size.size && size.stock > 0 && "border-border hover:border-accent hover:text-accent-text"
                    )}
                  >
                    {size.size}
                    {size.stock === 0 && (
                      <span className="absolute -bottom-4 left-0 right-0 text-center text-[8px] text-red-500">
                        {t("productDetail.outOfStockLabel")}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Clear warning when required size/color has not been selected yet */}
          {isInStock && hasMissingSelection && (
            <div
              role="alert"
              className={cn(
                "mt-2 flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium sm:text-sm",
                attemptedSubmit
                  ? "border-red-300 bg-red-50 text-red-700"
                  : "border-amber-300 bg-amber-50 text-amber-900"
              )}
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{getMissingSelectionMessage()}</span>
            </div>
          )}

          {/* Quantity + Actions — stack on mobile, row on desktop */}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
            {/* Quantity */}
            <div className="flex items-center justify-center rounded-lg border border-border sm:justify-start">
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-10 text-center text-sm font-medium">{quantity}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                onClick={() => setQuantity(quantity + 1)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {/* Add to cart — full width on mobile */}
            <Button
              size="lg"
              className={cn(
                "flex-1",
                isInStock && hasMissingSelection && "opacity-75"
              )}
              onClick={handleAddToCart}
              disabled={!isInStock}
            >
              <ShoppingBag className="mr-2 h-4 w-4" />
              {isInStock ? t("productDetail.addToCart") : t("productDetail.outOfStock")}
            </Button>

            {/* Wishlist + Share — icons only */}
            <div className="flex gap-2">
              <Button
                size="lg"
                variant="outline"
                onClick={handleWishlist}
                className={cn("flex-1 sm:flex-none", hasInWishlist && "border-red-500 text-red-500")}
              >
                <Heart className={cn("h-4 w-4", hasInWishlist && "fill-red-500")} />
              </Button>
              <Button size="lg" variant="outline" onClick={handleShare} className="flex-1 sm:flex-none">
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Buy now */}
          <Button
            size="lg"
            variant="secondary"
            className={cn(
              "mt-2 w-full bg-accent text-accent-foreground hover:bg-accent/90",
              isInStock && hasMissingSelection && "opacity-75"
            )}
            onClick={handleBuyNow}
            disabled={!isInStock}
          >
            {t("productDetail.buyNow")}
          </Button>

          {/* Stock indicator (for products without sizes/colors) — customers see In/Out only, no count */}
          {!hasVariants && (
            <div className="mt-2 flex items-center justify-center gap-2 text-xs">
              {isInStock ? (
                <>
                  <span className="inline-block h-2 w-2 rounded-full bg-green-500" />
                  <span className="font-medium text-green-700">In Stock</span>
                </>
              ) : (
                <>
                  <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
                  <span className="font-medium text-red-600">Out of Stock</span>
                </>
              )}
            </div>
          )}

          {/* Trust badges */}
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-border pt-4">
            <div className="flex flex-col items-center gap-1 text-center">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10">
                <Truck className="h-4 w-4 text-accent-text" />
              </div>
              <span className="text-[10px] font-medium text-muted-foreground">{t("productDetail.shippingInfo")}</span>
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10">
                <RefreshCw className="h-4 w-4 text-accent-text" />
              </div>
              <span className="text-[10px] font-medium text-muted-foreground">{t("productDetail.returnsInfo")}</span>
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10">
                <ShieldCheck className="h-4 w-4 text-accent-text" />
              </div>
              <span className="text-[10px] font-medium text-muted-foreground">{t("productDetail.paymentOptions")}</span>
            </div>
          </div>

          {/* Quick specs */}
          <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-border pt-4 text-xs sm:grid-cols-2">
            {product.fabric && (
              <div className="flex gap-1.5">
                <span className="font-medium text-muted-foreground">{t("productDetail.fabric")}:</span>
                <span className="text-foreground">{product.fabric}</span>
              </div>
            )}
            {product.fit && (
              <div className="flex gap-1.5">
                <span className="font-medium text-muted-foreground">{t("productDetail.fit")}:</span>
                <span className="text-foreground">{product.fit}</span>
              </div>
            )}
            {product.origin && (
              <div className="flex gap-1.5">
                <span className="font-medium text-muted-foreground">{t("productDetail.origin")}:</span>
                <span className="text-foreground">{product.origin}</span>
              </div>
            )}
            {product.care && (
              <div className="flex gap-1.5">
                <span className="font-medium text-muted-foreground">{t("productDetail.care")}:</span>
                <span className="text-foreground">{product.care}</span>
              </div>
            )}
            {product.weight != null && (
              <div className="flex gap-1.5">
                <span className="font-medium text-muted-foreground">Weight:</span>
                <span className="text-foreground">
                  {product.weight_unit === "g"
                    ? `${product.weight} g`
                    : `${product.weight} kg`}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===== Tabs Section ===== */}
      <div className="mt-10 overflow-x-hidden">
        <Tabs defaultValue="description">
          <TabsList className="flex w-full flex-wrap justify-start gap-2 border-b border-border sm:gap-6">
            <TabsTrigger value="description" className="text-xs sm:text-sm">{t("productDetail.description")}</TabsTrigger>
            <TabsTrigger value="specifications" className="text-xs sm:text-sm">{t("productDetail.specifications")}</TabsTrigger>
            <TabsTrigger value="reviews" className="text-xs sm:text-sm">{t("productDetail.reviews")} ({reviews.length})</TabsTrigger>
            <TabsTrigger value="shipping" className="text-xs sm:text-sm">{t("productDetail.shippingReturns")}</TabsTrigger>
          </TabsList>

          {/* Description */}
          <TabsContent value="description" className="mt-5">
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{product.description}</p>
            {product.care && (
              <div className="mt-4 rounded-lg bg-muted/30 p-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  {t("productDetail.careInstructions")}
                </h4>
                <p className="mt-1 text-sm text-muted-foreground">{product.care}</p>
              </div>
            )}
          </TabsContent>

          {/* Specifications */}
          <TabsContent value="specifications" className="mt-5">
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-sm">
                <tbody>
                  {product.fabric && (
                    <tr className="border-b border-border">
                      <td className="bg-muted/50 px-4 py-2.5 font-medium">{t("productDetail.fabric")}</td>
                      <td className="px-4 py-2.5">{product.fabric}</td>
                    </tr>
                  )}
                  {product.fit && (
                    <tr className="border-b border-border">
                      <td className="bg-muted/50 px-4 py-2.5 font-medium">{t("productDetail.fit")}</td>
                      <td className="px-4 py-2.5">{product.fit}</td>
                    </tr>
                  )}
                  {product.care && (
                    <tr className="border-b border-border">
                      <td className="bg-muted/50 px-4 py-2.5 font-medium">{t("productDetail.care")}</td>
                      <td className="px-4 py-2.5">{product.care}</td>
                    </tr>
                  )}
                  {product.origin && (
                    <tr className="border-b border-border">
                      <td className="bg-muted/50 px-4 py-2.5 font-medium">{t("productDetail.origin")}</td>
                      <td className="px-4 py-2.5">{product.origin}</td>
                    </tr>
                  )}
                  {product.weight != null && (
                    <tr className="border-b border-border">
                      <td className="bg-muted/50 px-4 py-2.5 font-medium">Weight</td>
                      <td className="px-4 py-2.5">
                        {product.weight_unit === "g"
                          ? `${product.weight} g`
                          : `${product.weight} kg`}
                      </td>
                    </tr>
                  )}
                  {customSpecs.map((spec, idx) => (
                    <tr key={idx} className="border-b border-border">
                      <td className="bg-muted/50 px-4 py-2.5 font-medium">{spec.key}</td>
                      <td className="px-4 py-2.5">{spec.value}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="bg-muted/50 px-4 py-2.5 font-medium">{t("products.sku")}</td>
                    <td className="px-4 py-2.5">{product.sku}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </TabsContent>

          {/* Reviews */}
          <TabsContent value="reviews" className="mt-5">
            {/* Existing reviews */}
            {reviews.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm font-medium">{t("productDetail.noReviews")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("productDetail.beFirst")}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((review) => (
                  <div key={review.id} className="rounded-lg border border-border/60 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/10 text-sm font-semibold text-accent-text">
                          {review.user?.name?.[0] || t("productDetail.anonymous")[0]}
                        </div>
                        <div>
                          <div className="text-sm font-medium">{review.user?.name || t("productDetail.anonymous")}</div>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star key={idx} className={cn("h-3 w-3", idx < review.rating ? "fill-accent text-accent-text" : "text-muted-foreground")} />
                            ))}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {review.title && <h4 className="mt-2 text-sm font-medium">{review.title}</h4>}
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{review.content}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Write a review form */}
            <ReviewForm productId={product.id} />
          </TabsContent>

          {/* Shipping */}
          <TabsContent value="shipping" className="mt-5">
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="rounded-lg border border-border/60 p-3">
                <h4 className="mb-1 font-medium text-foreground">{t("productDetail.shippingInfo")}</h4>
                <p>{t("productDetail.shippingDesc")}</p>
              </div>
              <div className="rounded-lg border border-border/60 p-3">
                <h4 className="mb-1 font-medium text-foreground">{t("productDetail.returnsInfo")}</h4>
                <p>{t("productDetail.returnsDesc")}</p>
              </div>
              <div className="rounded-lg border border-border/60 p-3">
                <h4 className="mb-1 font-medium text-foreground">{t("productDetail.paymentOptions")}</h4>
                <p>{t("productDetail.paymentDesc")}</p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-5 text-lg font-bold tracking-tight md:text-xl">
            {t("productDetail.relatedProducts")}
          </h2>
          {/* Related products */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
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
        </div>
      )}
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
      <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-center">
        <p className="text-sm font-medium text-green-700">
          ✓ Review submitted successfully!
        </p>
        <p className="mt-1 text-xs text-green-600">
          Your review will appear here after admin approval.
        </p>
        <button
          onClick={() => { setSubmitted(false); setShowForm(false); }}
          className="mt-2 text-xs text-green-700 hover:underline"
        >
          Close
        </button>
      </div>
    );
  }

  if (!showForm) {
    return (
      <div className="mt-6 border-t border-border pt-4">
        <Button variant="outline" onClick={() => setShowForm(true)}>
          Write a Review
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 rounded-lg border border-border/60 bg-card p-4 space-y-3">
      <h4 className="text-sm font-semibold">Write a Review</h4>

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
              <Star className={cn(
                "h-6 w-6 transition-colors",
                n <= form.rating ? "fill-accent text-accent-text" : "text-muted-foreground/30 hover:text-accent-text"
              )} />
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
            placeholder="John Doe"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium">Phone (optional)</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="01XXX-XXXXXX"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>
      </div>

      {/* Title */}
      <div className="space-y-1">
        <label className="text-xs font-medium">Title (optional)</label>
        <input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Great product!"
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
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
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={submitting || !form.name.trim()}>
          {submitting ? "Submitting..." : "Submit Review"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setShowForm(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
