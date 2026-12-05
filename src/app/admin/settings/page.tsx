"use client";

import * as React from "react";
import Link from "next/link";
import {
  Save,
  Store,
  Truck,
  Mail,
  Loader2,
  Image as ImageIcon,
  DollarSign,
  Search,
  Shield,
  ChevronRight,
  Settings,
  Globe,
  Share2,
  Phone,
  MapPin,
  Code2,
  Lock,
  Send,
  CheckCircle2,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "@/components/admin/image-upload";
import { PaymentMethodsConfig } from "@/components/admin/payment-methods-config";
import { CustomCodeEditor } from "@/components/admin/custom-code-editor";
import { ChangePasswordSection } from "@/components/admin/change-password-section";
import { invalidateLogoCache } from "@/components/logo";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type SettingsTab = "brand" | "contact" | "shipping" | "seo" | "security";

const SETTINGS_TABS: Array<{
  id: SettingsTab;
  label: string;
  desc: string;
  icon: typeof Store;
  usesMainSave: boolean;
}> = [
  {
    id: "brand",
    label: "Branding & Store",
    desc: "Logo, favicon & identity",
    icon: Store,
    usesMainSave: true,
  },
  {
    id: "contact",
    label: "Contact & Social",
    desc: "Phone, WhatsApp & links",
    icon: Mail,
    usesMainSave: true,
  },
  {
    id: "shipping",
    label: "Shipping & Payments",
    desc: "Delivery, USD rate & COD",
    icon: Truck,
    usesMainSave: true,
  },
  {
    id: "seo",
    label: "SEO & Tracking",
    desc: "Meta tags, OG & pixels",
    icon: Search,
    usesMainSave: true,
  },
  {
    id: "security",
    label: "Team & Security",
    desc: "Roles & admin password",
    icon: Shield,
    usesMainSave: false,
  },
];

function SectionCard({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs">
      <div className="flex items-start gap-3 border-b border-border/60 bg-muted/25 px-5 py-4 sm:px-6">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-accent shadow-2xs">
          {icon}
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </div>
  );
}

export default function AdminSettingsPage() {
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<SettingsTab>("brand");
  const [courierTab, setCourierTab] = React.useState<"steadfast" | "pathao" | "redx">("steadfast");

  // Form state — controlled inputs
  const [form, setForm] = React.useState({
    site_name: "alRakib.com",
    tagline: "Online Shopping in Bangladesh — Quality Bags, Fashion & Essentials",
    site_description:
      "Shop quality bags, school & travel bags, Panjabis, fashion & everyday essentials at alRakib.com with fast nationwide Cash on Delivery across Bangladesh.",
    // SEO / Site Identity
    meta_title: "alRakib.com — Online Shopping in Bangladesh",
    meta_description:
      "Shop quality bags, school & travel bags, Panjabis, fashion & everyday essentials at alRakib.com with fast nationwide Cash on Delivery across Bangladesh.",
    meta_keywords:
      "alRakib.com, online shopping Bangladesh, bags, school bags, travel bags, ladies bags, Panjabi, baby products, cash on delivery Bangladesh",
    og_title: "alRakib.com — Online Shopping in Bangladesh",
    og_description:
      "Shop quality bags, school & travel bags, Panjabis, fashion & everyday essentials at alRakib.com across Bangladesh.",
    logo_url: "",
    favicon_url: "",
    contact_email: "info@alrakib.com",
    contact_phone: "+880 1716-243949",
    whatsapp_number: "+880 1716-243949",
    address: "Shop no- 78, Muktijoddha Super Market, 3rd Floor, Mirpur-1, Dhaka-1216",
    facebook_url: "https://www.facebook.com/Alrakibfashionhouse/",
    instagram_url: "https://www.instagram.com/alrakibpunjabihouse/",
    youtube_url: "https://www.youtube.com/@Al-RakibFashionHouse",
    twitter_url: "",
    free_shipping_threshold: "2000",
    cod_inside_dhaka: "70",
    cod_outside_dhaka: "120",
    usd_rate: "110",
    // Courier API Credentials (left blank until configured by store admin)
    courier_default_provider: "steadfast",
    courier_steadfast_api_key: "",
    courier_steadfast_secret_key: "",
    courier_steadfast_base_url: "https://portal.packzy.com/api/v1",
    courier_pathao_client_id: "",
    courier_pathao_client_secret: "",
    courier_pathao_username: "",
    courier_pathao_password: "",
    courier_pathao_store_id: "",
    courier_pathao_sandbox: "false",
    courier_redx_token: "",
    courier_redx_pickup_store_id: "",
  });

  // Track previously-loaded logo/favicon URLs to invalidate cache only on change
  const initialLogoUrl = React.useRef<string>("");
  const initialFaviconUrl = React.useRef<string>("");

  React.useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.settings) {
          setForm((prev) => ({ ...prev, ...data.settings }));
          initialLogoUrl.current = data.settings.logo_url || "";
          initialFaviconUrl.current = data.settings.favicon_url || "";
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Settings saved successfully");

        const logoChanged = (form.logo_url || "") !== initialLogoUrl.current;
        const faviconChanged = (form.favicon_url || "") !== initialFaviconUrl.current;
        if (logoChanged || faviconChanged) {
          invalidateLogoCache();
          initialLogoUrl.current = form.logo_url || "";
          initialFaviconUrl.current = form.favicon_url || "";
          setTimeout(() => window.location.reload(), 600);
        }
      } else {
        toast.error(data.error || "Failed to save settings");
      }
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-2xl bg-primary/15" />
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent-text" />
          <span className="text-sm font-medium">Loading store settings...</span>
        </div>
      </div>
    );
  }

  const currentTabMeta = SETTINGS_TABS.find((t) => t.id === activeTab)!;

  return (
    <div>
      <AdminPageHeader
        badge="Store Configuration"
        title="Settings"
        description="Organized control center for branding, contact info, delivery, SEO, tracking, and security"
        icon={<Settings className="h-5 w-5" />}
        actions={
          <Button
            onClick={handleSave}
            disabled={saving}
            className="h-10 rounded-xl bg-accent px-4 text-xs font-bold text-accent-foreground shadow-sm hover:bg-accent/90"
          >
            {saving ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1.5 h-4 w-4" />
            )}
            Save Changes
          </Button>
        }
      />

      {/* Mobile / Tablet Horizontal Category Pills */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {SETTINGS_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                active
                  ? "bg-primary text-accent shadow-xs"
                  : "border border-border/70 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Two-Column Settings Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Sticky Settings Navigation (Desktop) */}
        <aside className="hidden lg:sticky lg:top-24 lg:col-span-3 lg:block">
          <div className="overflow-hidden rounded-2xl border border-border/70 bg-card p-2 shadow-xs">
            <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Sections
            </p>
            <nav className="space-y-1">
              {SETTINGS_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-foreground/80 hover:bg-muted/60"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                        active
                          ? "bg-accent text-accent-foreground"
                          : "bg-muted text-muted-foreground group-hover:text-foreground"
                      )}
                    >
                      <tab.icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "truncate text-xs font-bold",
                          active ? "text-primary-foreground" : "text-foreground"
                        )}
                      >
                        {tab.label}
                      </p>
                      <p
                        className={cn(
                          "truncate text-[10px]",
                          active ? "text-primary-foreground/70" : "text-muted-foreground"
                        )}
                      >
                        {tab.desc}
                      </p>
                    </div>
                    {active && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-accent" />}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Right Active Settings Content Panel */}
        <div className="space-y-6 lg:col-span-9">
          {/* ===== TAB 1: BRANDING & STORE ===== */}
          {activeTab === "brand" && (
            <>
              <SectionCard
                icon={<ImageIcon className="h-4.5 w-4.5" />}
                title="Brand Assets"
                description="Synced automatically across the storefront header, footer, mobile drawer, admin sidebar, and browser tabs"
              >
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                    <ImageUpload
                      label="Store Logo"
                      value={form.logo_url || ""}
                      onChange={(url) => update("logo_url", url)}
                      folder="brand"
                      aspectRatio="aspect-[2/1]"
                      hint="Recommended: 480×240px (2:1 landscape). Used in header, footer & admin."
                    />
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                    <ImageUpload
                      label="Favicon"
                      value={form.favicon_url || ""}
                      onChange={(url) => update("favicon_url", url)}
                      folder="brand"
                      aspectRatio="aspect-square"
                      hint="Recommended: 64×64px square PNG/ICO. Shown in browser tabs."
                    />
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                icon={<Store className="h-4.5 w-4.5" />}
                title="General Store Information"
                description="Core brand name, tagline, and summary used across metadata and storefront"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="siteName" className="text-xs font-semibold">
                      Site Name
                    </Label>
                    <Input
                      id="siteName"
                      value={form.site_name}
                      onChange={(e) => update("site_name", e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tagline" className="text-xs font-semibold">
                      Tagline
                    </Label>
                    <Input
                      id="tagline"
                      value={form.tagline}
                      onChange={(e) => update("tagline", e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="description" className="text-xs font-semibold">
                      Site Description
                    </Label>
                    <Textarea
                      id="description"
                      rows={3}
                      value={form.site_description}
                      onChange={(e) => update("site_description", e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {/* ===== TAB 2: CONTACT & SOCIAL ===== */}
          {activeTab === "contact" && (
            <>
              <SectionCard
                icon={<Phone className="h-4.5 w-4.5" />}
                title="Contact Information"
                description="Customer support phone, WhatsApp hotline, email, and showroom address"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-semibold">
                      Support Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={form.contact_email}
                      onChange={(e) => update("contact_email", e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone" className="text-xs font-semibold">
                      Support Phone / Hotline
                    </Label>
                    <Input
                      id="phone"
                      value={form.contact_phone}
                      onChange={(e) => update("contact_phone", e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="whatsapp" className="text-xs font-semibold">
                      WhatsApp Number
                    </Label>
                    <Input
                      id="whatsapp"
                      value={form.whatsapp_number}
                      onChange={(e) => update("whatsapp_number", e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="address" className="flex items-center gap-1 text-xs font-semibold">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      Store Address
                    </Label>
                    <Input
                      id="address"
                      value={form.address}
                      onChange={(e) => update("address", e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                icon={<Share2 className="h-4.5 w-4.5" />}
                title="Social Media Links"
                description="Official brand profiles linked in your website footer"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="fb" className="text-xs font-semibold">
                      Facebook Page URL
                    </Label>
                    <Input
                      id="fb"
                      value={form.facebook_url}
                      onChange={(e) => update("facebook_url", e.target.value)}
                      placeholder="https://facebook.com/..."
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ig" className="text-xs font-semibold">
                      Instagram URL
                    </Label>
                    <Input
                      id="ig"
                      value={form.instagram_url}
                      onChange={(e) => update("instagram_url", e.target.value)}
                      placeholder="https://instagram.com/..."
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="yt" className="text-xs font-semibold">
                      YouTube Channel URL
                    </Label>
                    <Input
                      id="yt"
                      value={form.youtube_url}
                      onChange={(e) => update("youtube_url", e.target.value)}
                      placeholder="https://youtube.com/..."
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tw" className="text-xs font-semibold">
                      Twitter / X URL (Optional)
                    </Label>
                    <Input
                      id="tw"
                      value={form.twitter_url}
                      onChange={(e) => update("twitter_url", e.target.value)}
                      placeholder="https://x.com/..."
                      className="h-10 rounded-xl"
                    />
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {/* ===== TAB 3: SHIPPING, CURRENCY & PAYMENTS ===== */}
          {activeTab === "shipping" && (
            <>
              <SectionCard
                icon={<Truck className="h-4.5 w-4.5" />}
                title="Shipping & Delivery Charges"
                description="Configure Cash on Delivery rates for Inside Dhaka, Outside Dhaka, and free shipping threshold"
              >
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="flatShip" className="text-xs font-semibold">
                      Inside Dhaka (৳)
                    </Label>
                    <Input
                      id="flatShip"
                      type="number"
                      value={form.cod_inside_dhaka}
                      onChange={(e) => update("cod_inside_dhaka", e.target.value)}
                      className="h-10 rounded-xl font-semibold"
                    />
                    <p className="text-[11px] text-muted-foreground">Standard 1–2 days</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="outsideShip" className="text-xs font-semibold">
                      Outside Dhaka (৳)
                    </Label>
                    <Input
                      id="outsideShip"
                      type="number"
                      value={form.cod_outside_dhaka}
                      onChange={(e) => update("cod_outside_dhaka", e.target.value)}
                      className="h-10 rounded-xl font-semibold"
                    />
                    <p className="text-[11px] text-muted-foreground">Nationwide 2–4 days</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="freeShip" className="text-xs font-semibold">
                      Free Shipping Threshold (৳)
                    </Label>
                    <Input
                      id="freeShip"
                      type="number"
                      value={form.free_shipping_threshold}
                      onChange={(e) => update("free_shipping_threshold", e.target.value)}
                      className="h-10 rounded-xl font-semibold"
                    />
                    <p className="text-[11px] text-muted-foreground">Minimum order for free shipping</p>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                icon={<DollarSign className="h-4.5 w-4.5" />}
                title="Currency Conversion (BDT ↔ USD)"
                description="Display conversion rate when customers toggle USD ($) in the header — orders always process in BDT"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="usdRate" className="text-xs font-semibold">
                      USD Exchange Rate (1 USD = ? ৳)
                    </Label>
                    <Input
                      id="usdRate"
                      type="number"
                      step="0.01"
                      min="1"
                      value={form.usd_rate}
                      onChange={(e) => update("usd_rate", e.target.value)}
                      placeholder="e.g. 110"
                      className="h-10 rounded-xl font-semibold"
                    />
                  </div>
                  <div className="flex items-center rounded-xl border border-accent/30 bg-accent/10 p-3.5 text-xs">
                    <div>
                      <p className="font-bold text-foreground">Live Preview</p>
                      <p className="mt-0.5 text-muted-foreground">
                        1 USD = <strong>৳{form.usd_rate || "110"}</strong> · A{" "}
                        <strong>৳1,100</strong> item displays as{" "}
                        <strong>${(1100 / Number(form.usd_rate || 110)).toFixed(2)}</strong>
                      </p>
                    </div>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                icon={<Send className="h-4.5 w-4.5" />}
                title="Courier API Integration (1-Click Order Entry)"
                description="Enter your Steadfast, Pathao, or RedX API credentials below to send orders directly to courier from Admin → Orders"
              >
                {/* Default Courier Provider Selector */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/25 p-3.5">
                  <div>
                    <p className="text-xs font-bold text-foreground">Default Courier Provider</p>
                    <p className="text-[11px] text-muted-foreground">
                      Pre-selected when you click &ldquo;Send to Courier&rdquo; on any order
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(["steadfast", "pathao", "redx"] as const).map((prov) => {
                      const active = form.courier_default_provider === prov;
                      const label =
                        prov === "steadfast" ? "Steadfast" : prov === "pathao" ? "Pathao" : "RedX";
                      return (
                        <button
                          key={prov}
                          type="button"
                          onClick={() => {
                            update("courier_default_provider", prov);
                            setCourierTab(prov);
                          }}
                          className={cn(
                            "rounded-lg px-3 py-1.5 text-xs font-bold transition-all",
                            active
                              ? "bg-primary text-accent shadow-2xs"
                              : "border border-border bg-card text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Provider Credential Sub-Tabs */}
                <div className="mb-4 flex flex-wrap gap-2 border-b border-border/60 pb-3">
                  {(
                    [
                      {
                        id: "steadfast" as const,
                        label: "Steadfast Courier",
                        ready: Boolean(
                          form.courier_steadfast_api_key && form.courier_steadfast_secret_key
                        ),
                      },
                      {
                        id: "pathao" as const,
                        label: "Pathao Courier",
                        ready: Boolean(
                          form.courier_pathao_client_id &&
                            form.courier_pathao_client_secret &&
                            form.courier_pathao_username &&
                            form.courier_pathao_password &&
                            form.courier_pathao_store_id
                        ),
                      },
                      {
                        id: "redx" as const,
                        label: "RedX Courier",
                        ready: Boolean(form.courier_redx_token),
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCourierTab(item.id)}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                        courierTab === item.id
                          ? "bg-accent text-accent-foreground shadow-2xs"
                          : "border border-border/70 bg-muted/30 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{item.label}</span>
                      {item.ready ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Ready
                        </span>
                      ) : (
                        <span className="rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          Empty
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Steadfast Credentials */}
                {courierTab === "steadfast" && (
                  <div className="space-y-4">
                    <p className="text-xs text-muted-foreground">
                      Get your <strong>API Key</strong> and <strong>Secret Key</strong> from{" "}
                      <span className="font-semibold text-foreground">
                        Steadfast Merchant Portal → More → API
                      </span>
                      . Paste them below and click <strong>Save Changes</strong>.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="sfApiKey" className="text-xs font-semibold">
                          Steadfast API Key
                        </Label>
                        <Input
                          id="sfApiKey"
                          value={form.courier_steadfast_api_key}
                          onChange={(e) => update("courier_steadfast_api_key", e.target.value)}
                          placeholder="Paste Steadfast Api-Key here"
                          className="h-10 rounded-xl font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="sfSecretKey" className="text-xs font-semibold">
                          Steadfast Secret Key
                        </Label>
                        <Input
                          id="sfSecretKey"
                          type="password"
                          value={form.courier_steadfast_secret_key}
                          onChange={(e) => update("courier_steadfast_secret_key", e.target.value)}
                          placeholder="Paste Steadfast Secret-Key here"
                          className="h-10 rounded-xl font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="sfBaseUrl" className="text-xs font-semibold">
                          API Base URL (Default: Packzy v1)
                        </Label>
                        <Input
                          id="sfBaseUrl"
                          value={form.courier_steadfast_base_url}
                          onChange={(e) => update("courier_steadfast_base_url", e.target.value)}
                          placeholder="https://portal.packzy.com/api/v1"
                          className="h-10 rounded-xl font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Pathao Credentials */}
                {courierTab === "pathao" && (
                  <div className="space-y-4">
                    <p className="text-xs text-muted-foreground">
                      Get these credentials from{" "}
                      <span className="font-semibold text-foreground">
                        Pathao Merchant Panel → Developer API
                      </span>{" "}
                      and your active Pickup Store ID.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="pathaoClientId" className="text-xs font-semibold">
                          Client ID
                        </Label>
                        <Input
                          id="pathaoClientId"
                          value={form.courier_pathao_client_id}
                          onChange={(e) => update("courier_pathao_client_id", e.target.value)}
                          placeholder="Paste Pathao Client ID"
                          className="h-10 rounded-xl font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="pathaoClientSecret" className="text-xs font-semibold">
                          Client Secret
                        </Label>
                        <Input
                          id="pathaoClientSecret"
                          type="password"
                          value={form.courier_pathao_client_secret}
                          onChange={(e) => update("courier_pathao_client_secret", e.target.value)}
                          placeholder="Paste Pathao Client Secret"
                          className="h-10 rounded-xl font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="pathaoUsername" className="text-xs font-semibold">
                          Merchant Email / Username
                        </Label>
                        <Input
                          id="pathaoUsername"
                          value={form.courier_pathao_username}
                          onChange={(e) => update("courier_pathao_username", e.target.value)}
                          placeholder="merchant@email.com"
                          className="h-10 rounded-xl text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="pathaoPassword" className="text-xs font-semibold">
                          Merchant Password
                        </Label>
                        <Input
                          id="pathaoPassword"
                          type="password"
                          value={form.courier_pathao_password}
                          onChange={(e) => update("courier_pathao_password", e.target.value)}
                          placeholder="Pathao account password"
                          className="h-10 rounded-xl text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="pathaoStoreId" className="text-xs font-semibold">
                          Pickup Store ID
                        </Label>
                        <Input
                          id="pathaoStoreId"
                          value={form.courier_pathao_store_id}
                          onChange={(e) => update("courier_pathao_store_id", e.target.value)}
                          placeholder="e.g. 12345"
                          className="h-10 rounded-xl font-mono text-xs"
                        />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                          <input
                            type="checkbox"
                            checked={form.courier_pathao_sandbox === "true"}
                            onChange={(e) =>
                              update("courier_pathao_sandbox", e.target.checked ? "true" : "false")
                            }
                            className="h-4 w-4 rounded border-border"
                          />
                          Use Pathao Sandbox (Testing mode)
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* RedX Credentials */}
                {courierTab === "redx" && (
                  <div className="space-y-4">
                    <p className="text-xs text-muted-foreground">
                      Generate an <strong>API Access Token</strong> from{" "}
                      <span className="font-semibold text-foreground">
                        RedX Merchant Panel → Open API / Integration
                      </span>
                      .
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="redxToken" className="text-xs font-semibold">
                          RedX API Access Token (JWT)
                        </Label>
                        <Input
                          id="redxToken"
                          type="password"
                          value={form.courier_redx_token}
                          onChange={(e) => update("courier_redx_token", e.target.value)}
                          placeholder="Paste RedX API Access Token here"
                          className="h-10 rounded-xl font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="redxStoreId" className="text-xs font-semibold">
                          Pickup Store ID (Optional)
                        </Label>
                        <Input
                          id="redxStoreId"
                          value={form.courier_redx_pickup_store_id}
                          onChange={(e) => update("courier_redx_pickup_store_id", e.target.value)}
                          placeholder="Optional RedX pickup store ID"
                          className="h-10 rounded-xl font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </SectionCard>

              <PaymentMethodsConfig />
            </>
          )}

          {/* ===== TAB 4: SEO & TRACKING ===== */}
          {activeTab === "seo" && (
            <>
              <SectionCard
                icon={<Globe className="h-4.5 w-4.5" />}
                title="SEO & Social Sharing (Open Graph)"
                description="Control how alrakib.com appears on Google Search, Facebook, and WhatsApp links"
              >
                {/* Live Google Search Snippet Preview */}
                <div className="mb-5 rounded-xl border border-border/70 bg-muted/25 p-4">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Google Search Preview
                  </p>
                  <p className="text-xs text-emerald-700">https://alrakib.com</p>
                  <p className="mt-0.5 text-base font-semibold text-blue-700">
                    {form.meta_title || "alrakib.com — Online Shopping in Bangladesh"}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {form.meta_description || "Enter a meta description below..."}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="metaTitle" className="text-xs font-semibold">
                        Meta Title
                      </Label>
                      <span className="text-[11px] text-muted-foreground">
                        {form.meta_title?.length || 0}/70 chars
                      </span>
                    </div>
                    <Input
                      id="metaTitle"
                      value={form.meta_title}
                      onChange={(e) => update("meta_title", e.target.value)}
                      placeholder="alrakib.com — Online Shopping in Bangladesh"
                      maxLength={70}
                      className="h-10 rounded-xl"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="metaDesc" className="text-xs font-semibold">
                        Meta Description
                      </Label>
                      <span className="text-[11px] text-muted-foreground">
                        {form.meta_description?.length || 0}/160 chars
                      </span>
                    </div>
                    <Textarea
                      id="metaDesc"
                      rows={3}
                      value={form.meta_description}
                      onChange={(e) => update("meta_description", e.target.value)}
                      placeholder="Brief description of your store shown in Google results."
                      maxLength={160}
                      className="rounded-xl"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="metaKeywords" className="text-xs font-semibold">
                      Meta Keywords (comma-separated)
                    </Label>
                    <Input
                      id="metaKeywords"
                      value={form.meta_keywords}
                      onChange={(e) => update("meta_keywords", e.target.value)}
                      placeholder="bags, panjabi, fashion, Bangladesh online shop"
                      className="h-10 rounded-xl"
                    />
                  </div>

                  <div className="grid gap-4 border-t border-border/60 pt-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="ogTitle" className="text-xs font-semibold">
                        Social Share Title (OG Title)
                      </Label>
                      <Input
                        id="ogTitle"
                        value={form.og_title}
                        onChange={(e) => update("og_title", e.target.value)}
                        className="h-10 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ogDesc" className="text-xs font-semibold">
                        Social Share Description (OG Description)
                      </Label>
                      <Input
                        id="ogDesc"
                        value={form.og_description}
                        onChange={(e) => update("og_description", e.target.value)}
                        className="h-10 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </SectionCard>

              <div className="space-y-2">
                <div className="flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Code2 className="h-3.5 w-3.5 text-accent-text" />
                  Analytics &amp; Tracking Scripts
                </div>
                <CustomCodeEditor />
              </div>
            </>
          )}

          {/* ===== TAB 5: TEAM & SECURITY ===== */}
          {activeTab === "security" && (
            <>
              <SectionCard
                icon={<Shield className="h-4.5 w-4.5" />}
                title="Users & Roles"
                description="Create staff or manager accounts with role-based permissions"
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5">
                    <span className="inline-flex rounded-full bg-accent/25 px-2 py-0.5 text-[10px] font-bold uppercase text-foreground">
                      Admin
                    </span>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Full access to products, orders, settings &amp; user creation.
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5">
                    <span className="inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                      Manager
                    </span>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Products, categories, orders &amp; content. No system settings.
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5">
                    <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                      Staff
                    </span>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      View and process orders only.
                    </p>
                  </div>
                </div>
                <Button asChild className="mt-4 rounded-xl bg-primary text-accent hover:bg-primary/90">
                  <Link href="/admin/users">
                    <Shield className="mr-2 h-4 w-4" />
                    Manage Users &amp; Roles
                    <ChevronRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              </SectionCard>

              <div className="space-y-2">
                <div className="flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Lock className="h-3.5 w-3.5 text-accent-text" />
                  Admin Account Security
                </div>
                <ChangePasswordSection />
              </div>
            </>
          )}

          {/* Contextual Bottom Save Bar for Main Settings Tabs */}
          {currentTabMeta.usesMainSave && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-5 py-3.5 shadow-xs">
              <p className="text-xs text-muted-foreground">
                Changes in <strong>{currentTabMeta.label}</strong> take effect immediately after saving.
              </p>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="h-10 rounded-xl bg-accent px-5 text-xs font-bold text-accent-foreground shadow-sm hover:bg-accent/90"
              >
                {saving ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-1.5 h-4 w-4" />
                )}
                Save Changes
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
