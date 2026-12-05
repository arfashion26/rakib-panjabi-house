"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Truck,
  CreditCard,
  Lock,
  Loader2,
  ShoppingBag,
  ArrowRight,
  MapPin,
  User,
  Phone,
  Check,
  CheckCircle2,
  ShieldCheck,
  Tag,
  X,
  Gift,
  FileText,
} from "lucide-react";
import { useCart } from "@/lib/store";
import { placeOrder } from "@/lib/services/orders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Container } from "@/components/layout/container";
import { CheckoutWhatsAppHelp } from "@/components/checkout/checkout-whatsapp-help";
import { formatPrice } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/language-context";
import { toast } from "sonner";

// COD charge based on delivery area
const COD_CHARGES = {
  inside_dhaka: 70,
  outside_dhaka: 120,
};

interface PaymentMethod {
  id: string;
  name: string;
  nameBn: string;
  desc: string;
  descBn: string;
  icon: string;
  recommended?: boolean;
  alwaysShow?: boolean;
  enabled: boolean;
}

interface CouponData {
  id: string;
  code: string;
  type: string;
  value: number;
  description: string | null;
  discount: number;
  freeShipping: boolean;
}

interface GiftCardOrder {
  type: "gift_card";
  amount: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  message: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, getSubtotal, clearCart } = useCart();
  const { t, locale } = useLanguage();
  const [processing, setProcessing] = React.useState(false);
  const [orderPlaced, setOrderPlaced] = React.useState(false);

  // Payment methods from API
  const [paymentMethods, setPaymentMethods] = React.useState<PaymentMethod[]>([
    {
      id: "cod",
      name: "Cash on Delivery",
      nameBn: "ক্যাশ অন ডেলিভারি",
      desc: "Pay with cash when you receive your order",
      descBn: "অর্ডার পেয়ে টাকা দিন",
      icon: "💵",
      recommended: true,
      alwaysShow: true,
      enabled: true,
    },
  ]);

  // Gift card order (if redirected from /gift-cards)
  const [giftCardOrder, setGiftCardOrder] = React.useState<GiftCardOrder | null>(null);

  // Coupon state
  const [couponCode, setCouponCode] = React.useState("");
  const [couponData, setCouponData] = React.useState<CouponData | null>(null);
  const [couponLoading, setCouponLoading] = React.useState(false);

  // Form state
  const [form, setForm] = React.useState({
    name: "",
    phone: "",
    address: "",
    area: "inside_dhaka" as "inside_dhaka" | "outside_dhaka",
    payment: "cod",
    note: "",
  });
  // Inline field errors (shown as red text under each field + red border).
  // Cleared per-field as the user edits that field.
  const [errors, setErrors] = React.useState<{
    name?: string;
    phone?: string;
    address?: string;
  }>({});

  // Load payment methods + gift card order on mount
  React.useEffect(() => {
    // Load gift card order from sessionStorage
    const gc = sessionStorage.getItem("giftCardOrder");
    if (gc) {
      try {
        const parsed = JSON.parse(gc) as GiftCardOrder;
        setGiftCardOrder(parsed);
        // Pre-fill sender name if available
        if (parsed.senderName && parsed.senderName !== "Anonymous") {
          setForm((f) => ({ ...f, name: parsed.senderName }));
        }
      } catch {}
    }

    // Load payment methods from API
    fetch("/api/payment-methods")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.methods?.length > 0) {
          setPaymentMethods(data.methods);
          // If the default payment is not enabled, switch to first enabled
          const enabled = data.methods.filter((m: PaymentMethod) => m.enabled);
          if (enabled.length > 0 && !enabled.find((m: PaymentMethod) => m.id === form.payment)) {
            setForm((f) => ({ ...f, payment: enabled[0].id }));
          }
        }
      })
      .catch(() => {
        // Keep default (COD only)
      });
  }, []);

  const subtotal = giftCardOrder ? giftCardOrder.amount : getSubtotal();
  const couponDiscount = couponData?.discount || 0;
  // Delivery charge: inside Dhaka ৳70 / outside Dhaka ৳120. Applies to
  // physical orders paid by COD (gift-card/digital orders ship free).
  // A FREE_SHIPPING coupon zeroes it out so the invoice shows "Free".
  const freeShipping = !!couponData?.freeShipping;
  const codCharge =
    form.payment === "cod" && !giftCardOrder && !freeShipping
      ? COD_CHARGES[form.area]
      : 0;
  const total = Math.max(0, subtotal - couponDiscount) + codCharge;

  // Redirect to cart if empty AND no gift card order AND no order was placed
  React.useEffect(() => {
    if (items.length === 0 && !orderPlaced && !giftCardOrder) {
      router.push("/cart");
    }
  }, [items.length, orderPlaced, giftCardOrder, router]);

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    // Clear the error for this field as soon as the user starts fixing it.
    setErrors((prev) =>
      key in prev ? { ...prev, [key]: undefined } : prev
    );
  }

  async function applyCoupon() {
    if (!couponCode.trim()) {
      toast.error(locale === "bn" ? "কুপন কোড লিখুন" : "Please enter a coupon code");
      return;
    }
    setCouponLoading(true);
    setCouponData(null);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode.trim(), subtotal }),
      });
      const data = await res.json();
      if (data.success) {
        // Merge coupon object + discount + freeShipping into one state object
        setCouponData({
          ...data.coupon,
          discount: data.discount,
          freeShipping: data.freeShipping,
        });
        toast.success(
          locale === "bn"
            ? `কুপন প্রয়োগ হয়েছে! আপনি ${formatPrice(data.discount)} সাশ্রয় করেছেন`
            : `Coupon applied! You saved ${formatPrice(data.discount)}`
        );
      } else {
        toast.error(data.error || "Invalid coupon code");
      }
    } catch {
      toast.error("Failed to validate coupon");
    } finally {
      setCouponLoading(false);
    }
  }

  function removeCoupon() {
    setCouponData(null);
    setCouponCode("");
    toast.success(locale === "bn" ? "কুপন সরানো হয়েছে" : "Coupon removed");
  }

  function validate() {
    const nextErrors: { name?: string; phone?: string; address?: string } = {};

    // Name — required, at least 2 characters.
    const nameTrim = form.name.trim();
    if (!nameTrim) {
      nextErrors.name =
        locale === "bn" ? "আপনার নাম লিখুন" : "Please enter your name";
    } else if (nameTrim.length < 2) {
      nextErrors.name =
        locale === "bn"
          ? "নাম কমপক্ষে ২ অক্ষরের হতে হবে"
          : "Name is too short";
    }

    // Phone — required, valid Bangladeshi mobile number.
    // Accepts 01XXXXXXXXX (11 digits) or 8801XXXXXXXXX (13 digits).
    const phoneTrim = form.phone.trim();
    if (!phoneTrim) {
      nextErrors.phone =
        locale === "bn" ? "ফোন নাম্বার লিখুন" : "Please enter your phone number";
    } else {
      const digits = phoneTrim.replace(/[^0-9]/g, "");
      const validLocal = /^01[3-9]\d{8}$/.test(digits);
      const validIntl = /^8801[3-9]\d{8}$/.test(digits);
      if (!validLocal && !validIntl) {
        nextErrors.phone =
          locale === "bn"
            ? "সঠিক ফোন নাম্বার দিন (যেমন: 01XXXXXXXXX)"
            : "Enter a valid phone number (e.g. 01XXXXXXXXX)";
      }
    }

    // Address — required for physical delivery (skipped for gift cards).
    // Must be detailed enough to ship to (at least 10 characters).
    if (!giftCardOrder) {
      const addrTrim = form.address.trim();
      if (!addrTrim) {
        nextErrors.address =
          locale === "bn"
            ? "ডেলিভারি ঠিকানা লিখুন"
            : "Please enter your delivery address";
      } else if (addrTrim.length < 10) {
        nextErrors.address =
          locale === "bn"
            ? "সম্পূর্ণ ঠিকানা লিখুন (বাড়ি, রোড, এরিয়া, থানা)"
            : "Please enter a complete address (house, road, area)";
      }
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      // Toast the first problem so it is noticeable even if the field is
      // off-screen, plus focus and scroll to the first invalid field.
      const firstKey = (nextErrors.name ? "name" : nextErrors.phone ? "phone" : "address") as
        | "name"
        | "phone"
        | "address";
      toast.error(nextErrors[firstKey] || "");
      const el = document.getElementById(firstKey);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus();
      }
      return false;
    }
    return true;
  }

  async function placeOrderHandler() {
    if (!validate()) return;

    setProcessing(true);
    try {
      // For gift card orders, items is empty — the order represents the gift card purchase
      const orderItems = giftCardOrder
        ? [
            {
              productId: "gift-card",
              name: `Gift Card (৳${giftCardOrder.amount}) — ${giftCardOrder.recipientName}`,
              slug: "gift-card",
              sku: `GIFT-${giftCardOrder.amount}`,
              price: giftCardOrder.amount,
              discountPrice: null,
              quantity: 1,
              selectedSize: null,
              selectedColor: null,
            },
          ]
        : items.map((item) => ({
            productId: item.productId,
            name: item.name,
            slug: item.slug,
            sku: item.sku,
            price: item.price,
            discountPrice: item.discountPrice,
            quantity: item.quantity,
            selectedSize: item.selectedSize,
            selectedColor: item.selectedColor,
          }));

      const result = await placeOrder({
        name: form.name,
        phone: form.phone,
        address: giftCardOrder ? `Digital delivery to ${giftCardOrder.recipientEmail}` : form.address,
        area: form.area,
        payment: form.payment,
        note: form.note,
        items: orderItems,
        subtotal,
        // Persist the real delivery charge (inside/outside Dhaka, or 0 for
        // gift cards / FREE_SHIPPING coupons) so the invoice shows the
        // correct amount instead of always 0 / "Free".
        shippingCost: codCharge,
        codCharge,
        total,
        coupon: couponData
          ? {
              id: couponData.id,
              code: couponData.code,
              discount: couponData.discount,
            }
          : null,
        giftCard: giftCardOrder,
      });

      if (result.success) {
        setOrderPlaced(true);
        clearCart();
        // Clear gift card order from sessionStorage
        if (giftCardOrder) {
          sessionStorage.removeItem("giftCardOrder");
        }
        sessionStorage.setItem("lastOrderNumber", result.orderNumber || "");
        sessionStorage.setItem("lastOrderPhone", form.phone);
        sessionStorage.setItem("lastOrderNewUser", String(result.isNewUser || false));
        router.replace("/thank-you");
        return;
      } else {
        setProcessing(false);
        toast.error(result.error || "Failed to place order. Please try again.");
      }
    } catch (error: any) {
      setProcessing(false);
      toast.error("An unexpected error occurred. Please try again.");
    }
  }

  // Hide page if cart empty AND no gift card AND no order placed
  if (items.length === 0 && !orderPlaced && !giftCardOrder) {
    return null;
  }

  const isGiftCard = !!giftCardOrder;

  const totalItemCount = isGiftCard
    ? 1
    : items.reduce((sum, item) => sum + item.quantity, 0);

  // Live field validity indicators for instant, helpful feedback inside Delivery Information
  const isNameValid = form.name.trim().length >= 2;
  const phoneDigits = form.phone.trim().replace(/[^0-9]/g, "");
  const isPhoneValid = /^01[3-9]\d{8}$/.test(phoneDigits) || /^8801[3-9]\d{8}$/.test(phoneDigits);
  const isAddressValid = isGiftCard || form.address.trim().length >= 10;
  const requiredTotal = isGiftCard ? 2 : 3;
  const completedRequired =
    (isNameValid ? 1 : 0) + (isPhoneValid ? 1 : 0) + (!isGiftCard && isAddressValid ? 1 : 0);
  const isStep1Complete = completedRequired === requiredTotal;

  return (
    <Container className="py-6 sm:py-10">
      {/* Breadcrumb */}
      <nav className="mb-5 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="transition-colors hover:text-accent-text">
          {t("common.home")}
        </Link>
        <span>/</span>
        {isGiftCard ? (
          <Link href="/gift-cards" className="transition-colors hover:text-accent-text">
            {t("giftCards.title")}
          </Link>
        ) : (
          <Link href="/cart" className="transition-colors hover:text-accent-text">
            {t("common.cart")}
          </Link>
        )}
        <span>/</span>
        <span className="font-medium text-foreground">{t("checkout.title")}</span>
      </nav>

      {/* Gift card banner */}
      {isGiftCard && (
        <div className="mb-6 rounded-2xl border border-accent/30 bg-accent/5 p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent-text">
              <Gift className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-accent-text">
                {locale === "bn" ? "গিফট কার্ড অর্ডার" : "Gift Card Order"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {locale === "bn"
                  ? `প্রাপক: ${giftCardOrder!.recipientName} (${giftCardOrder!.recipientEmail}) · পরিমাণ: ৳${giftCardOrder!.amount}`
                  : `Recipient: ${giftCardOrder!.recipientName} (${giftCardOrder!.recipientEmail}) · Amount: ৳${giftCardOrder!.amount}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (confirm(locale === "bn" ? "গিফট কার্ড অর্ডার বাতিল করবেন?" : "Cancel gift card order?")) {
                  sessionStorage.removeItem("giftCardOrder");
                  setGiftCardOrder(null);
                  router.push("/gift-cards");
                }
              }}
              className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600"
            >
              {locale === "bn" ? "বাতিল" : "Cancel"}
            </button>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl md:text-4xl">
            {t("checkout.title")}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {locale === "bn"
              ? "মাত্র ২টি সহজ ধাপে তথ্য দিয়ে আপনার অর্ডার কনফার্ম করুন"
              : "Fill in your details below to confirm your order in 2 quick steps"}
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>{locale === "bn" ? "নিরাপদ চেকআউট" : "Secure Checkout"}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_410px] lg:gap-8">
        {/* Left Column: Step 1 & Step 2 */}
        <div className="space-y-6">
          {/* Step 1: Delivery Information — crystal-clear guided form */}
          <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
            {/* Step 1 Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-gradient-to-r from-primary/[0.04] via-accent/10 to-transparent px-5 py-4 sm:px-7">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold shadow-xs transition-colors",
                    isStep1Complete
                      ? "bg-emerald-600 text-white"
                      : "bg-primary text-accent"
                  )}
                >
                  {isStep1Complete ? <Check className="h-4.5 w-4.5" /> : "1"}
                </span>
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-foreground sm:text-lg">
                    <MapPin className="h-4.5 w-4.5 text-accent-text" />
                    {t("checkout.deliveryInfo")}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {locale === "bn"
                      ? "নিচের তথ্যগুলো পূরণ করুন — প্রতিটি ঘরে কী লিখবেন তা উদাহরণসহ দেওয়া আছে"
                      : "Fill in your contact & address details below — examples are shown in each field"}
                  </p>
                </div>
              </div>

              {/* Live Completion Pill */}
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition-colors",
                  isStep1Complete
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {isStep1Complete ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {locale === "bn" ? "সম্পূর্ণ হয়েছে" : "Completed"}
                  </>
                ) : (
                  <>
                    {completedRequired}/{requiredTotal}{" "}
                    {locale === "bn" ? "পূরণ হয়েছে" : "filled"}
                  </>
                )}
              </span>
            </div>

            <div className="space-y-6 p-5 sm:p-7">
              {/* Sub-group 1: Contact Details */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-1 rounded-full bg-accent" />
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {locale === "bn" ? "আপনার যোগাযোগের তথ্য" : "Contact Information"}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="name" className="text-sm font-semibold text-foreground">
                        {t("checkout.fullName")}{" "}
                        <span className="text-red-500" aria-hidden="true">*</span>
                      </Label>
                      <span className="text-[11px] text-muted-foreground">
                        {locale === "bn" ? "রিসিভারের নাম" : "Receiver's name"}
                      </span>
                    </div>
                    <div className="relative">
                      <User
                        className={cn(
                          "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors",
                          errors.name
                            ? "text-red-500"
                            : isNameValid
                              ? "text-emerald-600"
                              : "text-muted-foreground"
                        )}
                      />
                      <Input
                        id="name"
                        autoComplete="name"
                        placeholder={
                          locale === "bn" ? "যেমন: মোঃ রাকিব হোসেন" : "e.g. Md. Rakib Hossain"
                        }
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        className={cn(
                          "h-11 rounded-xl border-2 bg-muted/20 pl-10 pr-9 text-sm font-medium transition-all focus:bg-background",
                          errors.name
                            ? "border-red-400 bg-red-50/40 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                            : isNameValid
                              ? "border-emerald-400/70 bg-emerald-50/20 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                              : "border-border/80 focus-visible:border-primary focus-visible:ring-accent/30"
                        )}
                        required
                        aria-invalid={!!errors.name}
                      />
                      {isNameValid && !errors.name && (
                        <CheckCircle2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                      )}
                    </div>
                    {errors.name ? (
                      <p className="flex items-center gap-1 text-xs font-medium text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.name}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        {locale === "bn"
                          ? "পার্সেল যিনি রিসিভ করবেন তার পূর্ণ নাম লিখুন"
                          : "Full name of the person receiving the parcel"}
                      </p>
                    )}
                  </div>

                  {/* Mobile Number */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="phone" className="text-sm font-semibold text-foreground">
                        {t("checkout.phoneNumber")}{" "}
                        <span className="text-red-500" aria-hidden="true">*</span>
                      </Label>
                      <span className="text-[11px] text-muted-foreground">
                        {locale === "bn" ? "১১ ডিজিট (BD)" : "11 digits (BD)"}
                      </span>
                    </div>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5 border-r border-border/80 pr-2 text-xs font-bold text-foreground/80">
                        <Phone
                          className={cn(
                            "h-3.5 w-3.5",
                            errors.phone
                              ? "text-red-500"
                              : isPhoneValid
                                ? "text-emerald-600"
                                : "text-muted-foreground"
                          )}
                        />
                        +88
                      </span>
                      <Input
                        id="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="017XXXXXXXX"
                        value={form.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        className={cn(
                          "h-11 rounded-xl border-2 bg-muted/20 pl-[4.5rem] pr-9 text-sm font-medium tracking-wide transition-all focus:bg-background",
                          errors.phone
                            ? "border-red-400 bg-red-50/40 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                            : isPhoneValid
                              ? "border-emerald-400/70 bg-emerald-50/20 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                              : "border-border/80 focus-visible:border-primary focus-visible:ring-accent/30"
                        )}
                        required
                        aria-invalid={!!errors.phone}
                      />
                      {isPhoneValid && !errors.phone && (
                        <CheckCircle2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                      )}
                    </div>
                    {errors.phone ? (
                      <p className="flex items-center gap-1 text-xs font-medium text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.phone}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        {locale === "bn"
                          ? "ডেলিভারির আগে কুরিয়ার থেকে এই নাম্বারে কল করা হবে"
                          : "Courier will call this number before delivery"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Sub-group 2: Delivery Area & Full Address (hidden for digital gift cards) */}
              {!isGiftCard && (
                <div className="space-y-4 border-t border-border/60 pt-5">
                  <div className="flex items-center gap-2">
                    <span className="h-4 w-1 rounded-full bg-accent" />
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {locale === "bn" ? "ডেলিভারি এরিয়া ও সম্পূর্ণ ঠিকানা" : "Delivery Zone & Address"}
                    </p>
                  </div>

                  {/* Delivery Area Selection — clear visual cards */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-sm font-semibold text-foreground">
                        {t("checkout.deliveryArea")}{" "}
                        <span className="text-red-500" aria-hidden="true">*</span>
                      </Label>
                      <span className="text-[11px] text-muted-foreground">
                        {locale === "bn" ? "যেকোনো একটি বেছে নিন" : "Select one zone"}
                      </span>
                    </div>

                    <RadioGroup
                      value={form.area}
                      onValueChange={(v) =>
                        updateField("area", v as "inside_dhaka" | "outside_dhaka")
                      }
                      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                    >
                      <label
                        htmlFor="inside_dhaka"
                        className={cn(
                          "relative flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 p-3.5 transition-all",
                          form.area === "inside_dhaka"
                            ? "border-primary bg-accent/15 shadow-xs ring-2 ring-accent/30"
                            : "border-border/80 bg-muted/20 hover:border-primary/40 hover:bg-muted/40"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value="inside_dhaka" id="inside_dhaka" />
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                              <Truck className="h-3.5 w-3.5 text-accent-text" />
                              {t("checkout.insideDhaka")}
                            </div>
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              {t("checkout.deliveryInsideDhaka")}
                            </div>
                          </div>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold tabular-nums",
                            form.area === "inside_dhaka"
                              ? "bg-primary text-accent"
                              : "bg-muted text-foreground"
                          )}
                        >
                          ৳{COD_CHARGES.inside_dhaka}
                        </span>
                      </label>

                      <label
                        htmlFor="outside_dhaka"
                        className={cn(
                          "relative flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 p-3.5 transition-all",
                          form.area === "outside_dhaka"
                            ? "border-primary bg-accent/15 shadow-xs ring-2 ring-accent/30"
                            : "border-border/80 bg-muted/20 hover:border-primary/40 hover:bg-muted/40"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value="outside_dhaka" id="outside_dhaka" />
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                              <Truck className="h-3.5 w-3.5 text-accent-text" />
                              {t("checkout.outsideDhaka")}
                            </div>
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              {t("checkout.deliveryOutsideDhaka")}
                            </div>
                          </div>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold tabular-nums",
                            form.area === "outside_dhaka"
                              ? "bg-primary text-accent"
                              : "bg-muted text-foreground"
                          )}
                        >
                          ৳{COD_CHARGES.outside_dhaka}
                        </span>
                      </label>
                    </RadioGroup>
                  </div>

                  {/* Full Delivery Address with Clear Inclusion Checklist */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <Label htmlFor="address" className="text-sm font-semibold text-foreground">
                        {t("checkout.deliveryAddress")}{" "}
                        <span className="text-red-500" aria-hidden="true">*</span>
                      </Label>
                      <div className="flex flex-wrap items-center gap-1 text-[10px] font-medium text-muted-foreground">
                        <span className="rounded bg-muted px-1.5 py-0.5">
                          {locale === "bn" ? "বাসা/ফ্ল্যাট" : "House/Flat"}
                        </span>
                        <span className="rounded bg-muted px-1.5 py-0.5">
                          {locale === "bn" ? "রোড/গ্রাম" : "Road/Area"}
                        </span>
                        <span className="rounded bg-muted px-1.5 py-0.5">
                          {locale === "bn" ? "থানা ও জেলা" : "Thana & District"}
                        </span>
                      </div>
                    </div>

                    <div className="relative">
                      <MapPin
                        className={cn(
                          "pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 transition-colors",
                          errors.address
                            ? "text-red-500"
                            : isAddressValid
                              ? "text-emerald-600"
                              : "text-muted-foreground"
                        )}
                      />
                      <textarea
                        id="address"
                        autoComplete="street-address"
                        placeholder={
                          locale === "bn"
                            ? "উদাহরণ: বাসা ১২, রোড ৫, ব্লক-সি, মিরপুর-১০, ঢাকা-১২১৬"
                            : "Example: House 12, Road 5, Block C, Mirpur-10, Dhaka-1216"
                        }
                        value={form.address}
                        onChange={(e) => updateField("address", e.target.value)}
                        rows={3}
                        required
                        aria-invalid={!!errors.address}
                        className={cn(
                          "w-full rounded-xl border-2 bg-muted/20 py-2.5 pl-10 pr-9 text-sm font-medium placeholder:font-normal placeholder:text-muted-foreground transition-all focus:bg-background focus:outline-none focus:ring-2",
                          errors.address
                            ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/20"
                            : isAddressValid
                              ? "border-emerald-400/70 bg-emerald-50/20 focus:border-emerald-500 focus:ring-emerald-500/20"
                              : "border-border/80 focus:border-primary focus:ring-accent/30"
                        )}
                      />
                      {isAddressValid && !errors.address && (
                        <CheckCircle2 className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-emerald-600" />
                      )}
                    </div>

                    {errors.address ? (
                      <p className="flex items-center gap-1 text-xs font-medium text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.address}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        {locale === "bn"
                          ? "সঠিক ও বিস্তারিত ঠিকানা দিলে দ্রুত হোম ডেলিভারি নিশ্চিত হয়"
                          : "A complete address helps our courier deliver directly to your doorstep"}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Sub-group 3: Optional Order Note */}
              <div className="space-y-1.5 border-t border-border/60 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="note" className="text-sm font-semibold text-foreground">
                    {t("checkout.orderNote")}
                  </Label>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    {locale === "bn" ? "ঐচ্ছিক / না দিলেও চলবে" : "Optional"}
                  </span>
                </div>
                <div className="relative">
                  <FileText className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
                  <textarea
                    id="note"
                    placeholder={
                      locale === "bn"
                        ? "যেমন: বিকাল ৫টার পর ডেলিভারি করবেন / পৌঁছানোর আগে কল দিবেন"
                        : "e.g. Call before arriving, deliver after 5 PM, special instructions..."
                    }
                    value={form.note}
                    onChange={(e) => updateField("note", e.target.value)}
                    rows={2}
                    className="w-full rounded-xl border-2 border-border/80 bg-muted/20 py-2.5 pl-10 pr-3.5 text-sm placeholder:text-muted-foreground transition-all focus:border-primary focus:bg-background focus:outline-none focus:ring-2 focus:ring-accent/30"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Step 2: Payment Method */}
          <section className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex items-start gap-3 border-b border-border/60 pb-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground shadow-xs">
                2
              </span>
              <div>
                <h2 className="flex items-center gap-2 font-serif text-lg font-semibold sm:text-xl">
                  <CreditCard className="h-4 w-4 text-accent-text" />
                  {t("checkout.paymentMethod")}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {locale === "bn"
                    ? "আপনার সুবিধামতো পেমেন্ট মাধ্যম নির্বাচন করুন"
                    : "Choose how you would like to pay for your order"}
                </p>
              </div>
            </div>

            <RadioGroup
              value={form.payment}
              onValueChange={(v) => updateField("payment", v)}
              className="space-y-3"
            >
              {paymentMethods.filter((m) => m.enabled).map((method) => {
                const isSelected = form.payment === method.id;
                return (
                  <label
                    key={method.id}
                    htmlFor={method.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3.5 rounded-xl border p-4 transition-all",
                      isSelected
                        ? "border-accent bg-accent/10 ring-2 ring-accent/20"
                        : "border-border bg-background hover:border-accent/60 hover:bg-muted/30"
                    )}
                  >
                    <RadioGroupItem value={method.id} id={method.id} />
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-xl">
                      {method.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {locale === "bn" ? method.nameBn : method.name}
                        </span>
                        {method.recommended && (
                          <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-[10px] font-semibold text-green-700">
                            {t("checkout.recommended")}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {locale === "bn" ? method.descBn : method.desc}
                      </div>
                    </div>
                    {method.id === "cod" && !isGiftCard && !freeShipping && (
                      <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 tabular-nums">
                        +৳{COD_CHARGES[form.area]}
                      </span>
                    )}
                  </label>
                );
              })}
            </RadioGroup>

            <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground">
              <Lock className="h-4 w-4 shrink-0 text-green-600" />
              <span>{t("checkout.securePayment")}</span>
            </div>
          </section>

          {/* Place order button (mobile) */}
          <div className="space-y-3 lg:hidden">
            <Button
              onClick={placeOrderHandler}
              disabled={processing}
              size="lg"
              className="h-12 w-full rounded-xl bg-accent text-base font-bold text-accent-foreground shadow-md transition-all hover:bg-accent/90 hover:shadow-lg active:scale-[0.99]"
            >
              {processing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("checkout.processing")}
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  {t("checkout.placeOrder")} — {formatPrice(total)}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>

            {/* WhatsApp help — directly under the Place Order button (mobile) */}
            <CheckoutWhatsAppHelp />
          </div>
        </div>

        {/* Right Column: Order Summary */}
        <aside className="lg:sticky lg:top-28 lg:h-fit">
          <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-3.5">
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold sm:text-xl">
                <ShoppingBag className="h-4 w-4 text-accent-text" />
                {t("checkout.orderSummary")}
              </h2>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                {totalItemCount}{" "}
                {locale === "bn" ? "টি আইটেম" : totalItemCount === 1 ? "item" : "items"}
              </span>
            </div>

            {/* Items */}
            <div className="mb-4 max-h-64 space-y-3 overflow-y-auto pr-1 scrollbar-elegant">
              {isGiftCard ? (
                <div className="flex items-center gap-3 rounded-xl bg-muted/30 p-2.5">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-accent/30 to-accent/10">
                    <div className="flex h-full w-full items-center justify-center">
                      <Gift className="h-6 w-6 text-accent-text" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {locale === "bn" ? "গিফট কার্ড" : "Gift Card"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {giftCardOrder!.recipientName} ({giftCardOrder!.recipientEmail})
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatPrice(giftCardOrder!.amount)}
                  </span>
                </div>
              ) : (
                items.map((item, idx) => {
                  const price = item.discountPrice ?? item.price;
                  const key = `${item.productId}-${item.selectedSize}-${item.selectedColor}-${idx}`;
                  return (
                    <div
                      key={key}
                      className="flex items-center gap-3 rounded-xl border border-border/50 bg-background/60 p-2.5"
                    >
                      <div
                        className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border/50 bg-muted"
                        style={{
                          background: item.image
                            ? `url(${item.image}) center/cover`
                            : `linear-gradient(135deg, #f5f5f0, #e5e5e0)`,
                        }}
                      >
                        {!item.image && (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="font-serif text-xs font-light text-muted-foreground/40">
                              RPH
                            </span>
                          </div>
                        )}
                        <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground shadow-xs">
                          {item.quantity}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-medium text-foreground">
                          {item.name}
                        </p>
                        {(item.selectedSize || item.selectedColor) && (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {item.selectedSize && (
                              <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                {t("productDetail.size")}: {item.selectedSize}
                              </span>
                            )}
                            {item.selectedColor && (
                              <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                {t("productDetail.color")}: {item.selectedColor}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums">
                        {formatPrice(price * item.quantity)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <Separator className="my-4" />

            {/* Coupon section */}
            <div className="mb-4">
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Tag className="h-3.5 w-3.5 text-accent-text" />
                {t("cartPage.promoCode")}
              </label>
              {couponData ? (
                <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50/70 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-green-800">{couponData.code}</p>
                    <p className="text-xs text-green-700">
                      {t("cartPage.youSave").replace("{amount}", formatPrice(couponData.discount))}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-green-700 hover:bg-green-100 hover:text-green-900"
                    onClick={removeCoupon}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder={t("cartPage.couponPlaceholder")}
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="h-10 rounded-xl text-sm"
                    disabled={couponLoading}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 shrink-0 rounded-xl px-4 font-medium"
                    onClick={applyCoupon}
                    disabled={couponLoading}
                  >
                    {couponLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      t("cartPage.applyCode")
                    )}
                  </Button>
                </div>
              )}
            </div>

            <Separator className="my-4" />

            {/* Totals */}
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t("checkout.subtotal")}</span>
                <span className="font-medium tabular-nums">{formatPrice(subtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex items-center justify-between text-green-700">
                  <span>{t("cartPage.discountLabel")}</span>
                  <span className="font-semibold tabular-nums">-{formatPrice(couponDiscount)}</span>
                </div>
              )}
              {!isGiftCard && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    {t("checkout.codCharge")} (
                    {form.area === "inside_dhaka"
                      ? t("checkout.insideDhaka")
                      : t("checkout.outsideDhaka")}
                    )
                  </span>
                  {codCharge > 0 ? (
                    <span className="font-medium tabular-nums">{formatPrice(codCharge)}</span>
                  ) : (
                    <span className="font-semibold text-green-600">
                      {locale === "bn" ? "ফ্রি" : "Free"}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Final Total Payable highlight box */}
            <div className="mt-4 flex items-center justify-between rounded-xl bg-muted/60 px-4 py-3">
              <span className="text-sm font-semibold text-foreground">
                {t("checkout.total")}
              </span>
              <span className="font-serif text-2xl font-bold text-foreground tabular-nums">
                {formatPrice(total)}
              </span>
            </div>

            {/* Place order button (desktop) */}
            <Button
              onClick={placeOrderHandler}
              disabled={processing}
              size="lg"
              className="mt-5 hidden h-12 w-full rounded-xl bg-accent text-base font-bold text-accent-foreground shadow-md transition-all hover:bg-accent/90 hover:shadow-lg active:scale-[0.99] lg:flex"
            >
              {processing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("checkout.processing")}
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  {t("checkout.placeOrder")} — {formatPrice(total)}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>

            {/* WhatsApp help — directly under the Place Order button (desktop) */}
            <div className="hidden lg:block">
              <CheckoutWhatsAppHelp />
            </div>

            {/* Trust badges */}
            <div className="mt-4 space-y-2 rounded-xl border border-border/50 bg-muted/30 p-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-green-600" />
                <span>{t("checkout.trustSecurePayment")}</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 shrink-0 text-accent-text" />
                <span>{t("checkout.trustFastDelivery")}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-green-600" />
                <span>{t("checkout.trustEasyReturns")}</span>
              </div>
            </div>
          </div>

          <Button variant="ghost" className="mt-3 w-full rounded-xl text-muted-foreground hover:text-foreground" asChild>
            <Link href={isGiftCard ? "/gift-cards" : "/shop"}>
              {t("cartPage.continueShopping")}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </aside>
      </div>
    </Container>
  );
}
