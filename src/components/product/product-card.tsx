"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Zap,
} from "lucide-react";
import { useLanguage } from "@/i18n/language-context";
import { useCurrency } from "@/i18n/currency-context";
import { useCart, useWishlist } from "@/lib/store";
import { cn } from "@/lib/utils";
import { calculateDiscount } from "@/lib/types";
import { toast } from "sonner";
import { ImageZoomButton } from "@/components/ui/image-zoom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ProductCardSize {
  id?: string;
  size: string;
  stock: number;
}

interface ProductCardColor {
  id?: string;
  name: string;
  hex_value: string;
  stock?: number;
}

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    price: number;
    discount_price?: number | null;
    short_description?: string | null;
    stock?: number | null;
    is_featured?: boolean;
    is_best_seller?: boolean;
    is_new_arrival?: boolean;
    is_flash_sale?: boolean;
    sizes?: ProductCardSize[];
    colors?: ProductCardColor[];
  };
  images?: string[];
  rating?: number;
  reviewCount?: number;
  sizes?: ProductCardSize[];
  colors?: ProductCardColor[];
  variant?: "default" | "compact";
  className?: string;
}

export function ProductCard({
  product,
  images = [],
  rating,
  reviewCount,
  sizes,
  colors,
  variant = "default",
  className,
}: ProductCardProps) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const { formatPrice } = useCurrency();
  const addItem = useCart((s) => s.addItem);
  const closeCart = useCart((s) => s.closeCart);
  const toggleWishlist = useWishlist((s) => s.toggle);
  const hasInWishlist = useWishlist((s) => s.has(product.id));

  const [quickSelectOpen, setQuickSelectOpen] = React.useState(false);
  const [selectedSize, setSelectedSize] = React.useState<string | null>(null);
  const [selectedColor, setSelectedColor] = React.useState<string | null>(null);
  const [quantity, setQuantity] = React.useState(1);
  const [attemptedSubmit, setAttemptedSubmit] = React.useState(false);

  const availableSizes = sizes ?? product.sizes ?? [];
  const availableColors = colors ?? product.colors ?? [];
  const hasSizes = availableSizes.length > 0;
  const hasColors = availableColors.length > 0;
  const hasVariants = hasSizes || hasColors;

  const isColorInStock = (color: ProductCardColor) =>
    color.stock === undefined || color.stock > 0;

  const hasAnySizeStock = !hasSizes || availableSizes.some((s) => s.stock > 0);
  const hasAnyColorStock = !hasColors || availableColors.some((c) => isColorInStock(c));
  const productHasStock = hasVariants
    ? hasAnySizeStock && hasAnyColorStock
    : product.stock === undefined || product.stock === null || product.stock > 0;

  const missingSize = hasSizes && !selectedSize;
  const missingColor = hasColors && !selectedColor;
  const hasMissingSelection = missingSize || missingColor;

  const finalPrice = product.discount_price ?? product.price;
  const discount = calculateDiscount(product.price, product.discount_price ?? null);
  const hasImageUrl = images.length > 0 && images[0];

  function getMissingSelectionMessage() {
    if (missingColor && missingSize) {
      return locale === "bn"
        ? "অনুগ্রহ করে কালার এবং সাইজ সিলেক্ট করুন"
        : "Please select a color and size";
    }
    if (missingColor) {
      return locale === "bn"
        ? "অনুগ্রহ করে একটি কালার সিলেক্ট করুন"
        : "Please select a color";
    }
    if (missingSize) {
      return locale === "bn"
        ? "অনুগ্রহ করে একটি সাইজ সিলেক্ট করুন"
        : "Please select a size";
    }
    return "";
  }

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!product.id) return;

    if (!productHasStock) {
      toast.error(t("productDetail.outOfStock"));
      return;
    }

    if (hasVariants) {
      setSelectedSize(null);
      setSelectedColor(null);
      setQuantity(1);
      setAttemptedSubmit(false);
      setQuickSelectOpen(true);
      return;
    }

    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: hasImageUrl ? images[0] : null,
        price: product.price,
        discountPrice: product.discount_price ?? null,
        selectedSize: null,
        selectedColor: null,
        sku: product.sku,
      },
      1
    );
    toast.success(t("productCard.addedToCart"));
  }

  function handleConfirmQuickSelect(goToCheckout: boolean) {
    if (!productHasStock) {
      toast.error(t("productDetail.outOfStock"));
      return;
    }

    if (hasMissingSelection) {
      setAttemptedSubmit(true);
      toast.error(getMissingSelectionMessage());
      return;
    }

    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: hasImageUrl ? images[0] : null,
        price: product.price,
        discountPrice: product.discount_price ?? null,
        selectedSize: selectedSize ?? null,
        selectedColor: selectedColor ?? null,
        sku: product.sku,
      },
      quantity
    );
    setQuickSelectOpen(false);
    toast.success(t("productCard.addedToCart"));

    if (goToCheckout) {
      closeCart();
      router.push("/checkout");
    }
  }

  function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
    toast.success(
      hasInWishlist ? t("productCard.removedFromWishlist") : t("productCard.addedToWishlist")
    );
  }

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm transition-all duration-300 hover:shadow-xl",
        className
      )}
    >
      {/* Image section — with brand-colored border */}
      <div className="relative aspect-square overflow-hidden border-b-2 border-accent bg-gray-50">
        <Link href={`/product/${product.slug}`} aria-label={product.name}>
          {hasImageUrl ? (
            <img
              src={images[0]}
              alt={product.name}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <>
              <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-serif text-4xl font-light text-gray-300">RPH</span>
              </div>
            </>
          )}
        </Link>

        {/* Badges — top left */}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {product.is_new_arrival && (
            <span className="rounded bg-accent px-1.5 py-0.5 text-[9px] font-bold text-accent-foreground">
              NEW
            </span>
          )}
          {product.is_best_seller && (
            <span className="rounded bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground">
              BEST
            </span>
          )}
          {product.is_flash_sale && (
            <span className="flex items-center gap-0.5 rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
              <Zap className="h-2 w-2" />
              SALE
            </span>
          )}
          {discount > 0 && (
            <span className="rounded bg-accent px-1.5 py-0.5 text-[9px] font-bold text-accent-foreground">
              -{discount}%
            </span>
          )}
        </div>

        {/* Wishlist — top right */}
        <button
          onClick={handleWishlist}
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-sm transition-all hover:bg-white hover:scale-110"
          aria-label="Wishlist"
        >
          <Heart className={cn("h-3.5 w-3.5", hasInWishlist ? "fill-red-500 text-red-500" : "text-gray-600")} />
        </button>

        {/* Zoom button — bottom right, appears on hover.
            Opens a full-screen modal where the image can be zoomed/panned. */}
        {hasImageUrl && (
          <ImageZoomButton
            src={images[0]}
            alt={product.name}
            className="absolute bottom-2 right-2"
          />
        )}
      </div>

      {/* Info section — white bg, brand-colored text */}
      <div className="flex flex-1 flex-col p-3">
        {/* Rating */}
        {rating !== undefined && (
          <div className="mb-1 flex items-center gap-1 text-[10px]">
            <Star className="h-2.5 w-2.5 fill-accent text-accent" />
            <span className="font-bold text-primary">{rating}</span>
            <span className="text-gray-400">({reviewCount || 0})</span>
          </div>
        )}

        {/* Product name */}
        <Link
          href={`/product/${product.slug}`}
          className="mb-2 line-clamp-2 text-xs font-medium leading-tight text-primary hover:text-accent"
        >
          {product.name}
        </Link>

        {/* Price (left) + Cart button (right, horizontal pill) */}
        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="text-base font-extrabold text-primary">
              {formatPrice(finalPrice)}
            </span>
            {product.discount_price && (
              <span className="text-[10px] text-gray-400 line-through">
                {formatPrice(product.price)}
              </span>
            )}
          </div>

          {/* Cart button — horizontal pill shape, brand gold */}
          <button
            onClick={handleAddToCart}
            disabled={!productHasStock}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-bold shadow-md transition-all",
              productHasStock
                ? "bg-accent text-accent-foreground hover:bg-accent/90 hover:scale-105 active:scale-95"
                : "cursor-not-allowed bg-muted text-muted-foreground shadow-none"
            )}
            aria-label={productHasStock ? "Add to cart" : t("productDetail.outOfStock")}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {productHasStock ? "Add" : t("productDetail.outOfStock")}
          </button>
        </div>
      </div>

      {/* Quick-Select Modal — shown when adding a product that has size/color options */}
      {hasVariants && (
        <Dialog
          open={quickSelectOpen}
          onOpenChange={(open) => {
            setQuickSelectOpen(open);
            if (!open) {
              setAttemptedSubmit(false);
            }
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="pr-6 text-left text-base font-bold leading-snug">
                {locale === "bn" ? "অপশন সিলেক্ট করুন" : "Select Options"}
              </DialogTitle>
              <DialogDescription className="text-left text-xs">
                {locale === "bn"
                  ? "কার্টে যোগ করার আগে পছন্দের সাইজ ও কালার বেছে নিন"
                  : "Choose your preferred options before adding to cart"}
              </DialogDescription>
            </DialogHeader>

            {/* Product summary */}
            <div className="flex items-center gap-3 rounded-lg border border-border/70 bg-muted/30 p-2.5">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                {hasImageUrl ? (
                  <img
                    src={images[0]}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <span className="font-serif text-sm text-muted-foreground/40">RPH</span>
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold text-foreground">
                  {product.name}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-sm font-bold text-primary">
                    {formatPrice(finalPrice)}
                  </span>
                  {product.discount_price && (
                    <span className="text-xs text-muted-foreground line-through">
                      {formatPrice(product.price)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Color selector */}
            {hasColors && (
              <div
                className={cn(
                  "rounded-lg p-2.5 transition-colors",
                  attemptedSubmit && missingColor
                    ? "border border-red-400 bg-red-50/70"
                    : "border border-transparent px-0 py-0"
                )}
              >
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium">
                    {t("productDetail.color")}:{" "}
                    <span
                      className={cn(
                        selectedColor
                          ? "text-accent-text font-semibold"
                          : attemptedSubmit && missingColor
                          ? "text-red-600 font-semibold"
                          : "text-muted-foreground"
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
                  {availableColors.map((color, idx) => {
                    const inStock = isColorInStock(color);
                    const isSelected = selectedColor === color.name;
                    return (
                      <button
                        key={color.id ?? `${color.name}-${idx}`}
                        type="button"
                        disabled={!inStock}
                        onClick={() => setSelectedColor(color.name)}
                        title={
                          inStock
                            ? color.name
                            : `${color.name} (${t("productDetail.outOfStock")})`
                        }
                        className={cn(
                          "relative flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
                          !inStock &&
                            "cursor-not-allowed border-border bg-muted text-muted-foreground/50 line-through opacity-60",
                          isSelected &&
                            inStock &&
                            "border-accent bg-accent/15 text-foreground ring-2 ring-accent/30",
                          !isSelected &&
                            inStock &&
                            "border-border hover:border-accent"
                        )}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: color.hex_value }}
                        />
                        <span>{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size selector */}
            {hasSizes && (
              <div
                className={cn(
                  "rounded-lg p-2.5 transition-colors",
                  attemptedSubmit && missingSize
                    ? "border border-red-400 bg-red-50/70"
                    : "border border-transparent px-0 py-0"
                )}
              >
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium">
                    {t("productDetail.size")}:{" "}
                    <span
                      className={cn(
                        selectedSize
                          ? "text-accent-text font-semibold"
                          : attemptedSubmit && missingSize
                          ? "text-red-600 font-semibold"
                          : "text-muted-foreground"
                      )}
                    >
                      {selectedSize ?? t("productDetail.selectPlaceholder")}
                    </span>
                  </label>
                  {attemptedSubmit && missingSize && (
                    <span className="text-xs font-semibold text-red-600">
                      {locale === "bn" ? "* সিলেক্ট করুন" : "* Required"}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableSizes.map((size, idx) => {
                    const outOfStock = size.stock <= 0;
                    const isSelected = selectedSize === size.size;
                    return (
                      <button
                        key={size.id ?? `${size.size}-${idx}`}
                        type="button"
                        disabled={outOfStock}
                        onClick={() => setSelectedSize(size.size)}
                        className={cn(
                          "relative flex h-9 min-w-10 items-center justify-center rounded-lg border px-3 text-sm font-medium transition-all",
                          outOfStock &&
                            "cursor-not-allowed border-border bg-muted text-muted-foreground/50 line-through",
                          isSelected &&
                            !outOfStock &&
                            "border-accent bg-accent/15 text-accent-text ring-2 ring-accent/30",
                          !isSelected &&
                            !outOfStock &&
                            "border-border hover:border-accent hover:text-accent-text"
                        )}
                      >
                        {size.size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity selector */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{t("productDetail.quantity")}</span>
              <div className="flex items-center rounded-lg border border-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-3.5 w-3.5" />
                </Button>
                <span className="w-8 text-center text-sm font-medium">{quantity}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setQuantity((q) => q + 1)}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {/* Inline warning when required options are not yet selected */}
            {hasMissingSelection && (
              <div
                role="alert"
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                  attemptedSubmit
                    ? "border-red-300 bg-red-50 text-red-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                )}
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{getMissingSelectionMessage()}</span>
              </div>
            )}

            {/* Modal actions */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                className={cn(
                  "flex-1",
                  hasMissingSelection && "opacity-90"
                )}
                onClick={() => handleConfirmQuickSelect(false)}
              >
                <ShoppingBag className="mr-2 h-4 w-4" />
                {t("productDetail.addToCart")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                className={cn(
                  "flex-1 bg-accent text-accent-foreground hover:bg-accent/90",
                  hasMissingSelection && "opacity-90"
                )}
                onClick={() => handleConfirmQuickSelect(true)}
              >
                {t("productDetail.buyNow")}
              </Button>
            </div>

            <div className="text-center">
              <Link
                href={`/product/${product.slug}`}
                onClick={() => setQuickSelectOpen(false)}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-accent-text hover:underline"
              >
                {locale === "bn" ? "প্রোডাক্টের বিস্তারিত দেখুন" : "View full product details"}
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
