"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Tag,
  Layers,
  Image as ImageIcon,
  FileText,
  Settings,
  LogOut,
  Menu,
  Home,
  Store,
  ChevronRight,
  FileEdit,
  Star,
  FolderOpen,
  MessageSquare,
  Shield,
  Plus,
  ExternalLink,
  PanelLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useLogoUrl } from "@/components/logo";
import { signOutAdmin } from "@/lib/auth-actions";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  group: "main" | "catalog" | "content" | "system";
}

const navItems: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, group: "main" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart, group: "main" },
  { href: "/admin/customers", label: "Customers", icon: Users, group: "main" },

  { href: "/admin/products", label: "Products", icon: Package, group: "catalog" },
  { href: "/admin/categories", label: "Categories", icon: Layers, group: "catalog" },
  { href: "/admin/coupons", label: "Coupons", icon: Tag, group: "catalog" },
  { href: "/admin/menu", label: "Menu", icon: PanelLeft, group: "catalog" },
  { href: "/admin/homepage", label: "Homepage", icon: Home, group: "catalog" },
  { href: "/admin/pages", label: "Pages", icon: FileEdit, group: "catalog" },

  { href: "/admin/banners", label: "Banners", icon: ImageIcon, group: "content" },
  { href: "/admin/blog", label: "Blog", icon: FileText, group: "content" },
  { href: "/admin/reviews", label: "Reviews", icon: Star, group: "content" },
  { href: "/admin/product-reviews", label: "P. Reviews", icon: MessageSquare, group: "content" },
  { href: "/admin/media", label: "Media", icon: FolderOpen, group: "content" },

  { href: "/admin/users", label: "Users & Roles", icon: Shield, group: "system" },
  { href: "/admin/settings", label: "Settings", icon: Settings, group: "system" },
];

const groupLabels: Record<NavItem["group"], string> = {
  main: "Store Management",
  catalog: "Catalog & Storefront",
  content: "Content & Media",
  system: "System",
};

const groupOrder: NavItem["group"][] = ["main", "catalog", "content", "system"];

export function AdminShell({
  children,
  initialLogoUrl,
  initialFaviconUrl,
}: {
  children: React.ReactNode;
  initialLogoUrl: string;
  initialFaviconUrl: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Sync live logo URL with frontend brand assets, using server-fetched URL immediately
  // so there is zero flash of the old fallback logo.
  const clientLogoUrl = useLogoUrl();
  const logoUrl =
    clientLogoUrl && clientLogoUrl !== "/logo.png" && clientLogoUrl !== "/logo.jpg"
      ? clientLogoUrl
      : initialLogoUrl || "/logo.png";

  // Ensure the browser tab favicon in Admin always matches the frontend favicon
  React.useEffect(() => {
    const iconHref = initialFaviconUrl || logoUrl;
    if (!iconHref) return;
    const rels = ["icon", "shortcut icon", "apple-touch-icon"];
    rels.forEach((rel) => {
      let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement("link");
        link.rel = rel;
        document.head.appendChild(link);
      }
      if (link.getAttribute("href") !== iconHref) {
        link.href = iconHref;
      }
    });
  }, [initialFaviconUrl, logoUrl]);

  // Standalone login page without admin sidebar
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const currentItem = navItems.find((item) =>
    item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)
  );
  const pageTitle = currentItem?.label || "Admin";
  const currentGroup = currentItem ? groupLabels[currentItem.group] : "Admin";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-primary text-primary-foreground">
      {/* Brand Logo Header — exact frontend logo */}
      <div className="border-b border-primary-foreground/10 bg-black/20 px-4 py-4">
        <Link href="/admin" onClick={() => setMobileOpen(false)} className="group block">
          <div className="flex items-center justify-between gap-2">
            <div className="relative flex h-16 w-44 items-center overflow-hidden sm:h-20 sm:w-48">
              <img
                src={logoUrl}
                alt="alrakib.com"
                className="h-full w-full object-contain object-left transition-transform duration-200 group-hover:scale-[1.03]"
              />
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-accent ring-1 ring-accent/25">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Admin Console
            </span>
            <span className="text-[11px] text-primary-foreground/45">alrakib.com</span>
          </div>
        </Link>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {groupOrder.map((group) => {
          const items = navItems.filter((i) => i.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} className="mb-5 last:mb-2">
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-primary-foreground/40">
                {groupLabels[group]}
              </p>
              <div className="space-y-1">
                {items.map((item) => {
                  const isActive =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all",
                        isActive
                          ? "bg-accent font-semibold text-accent-foreground shadow-sm"
                          : "text-primary-foreground/75 hover:bg-primary-foreground/[0.07] hover:text-primary-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                          isActive
                            ? "bg-accent-foreground/15 text-accent-foreground"
                            : "bg-primary-foreground/[0.06] text-primary-foreground/60 group-hover:bg-primary-foreground/10 group-hover:text-accent"
                        )}
                      >
                        <item.icon className="h-4 w-4" />
                      </span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {isActive && (
                        <ChevronRight className="h-3.5 w-3.5 text-accent-foreground/70" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="space-y-1.5 border-t border-primary-foreground/10 bg-black/15 p-3">
        <Button
          variant="ghost"
          className="h-10 w-full justify-start gap-2.5 rounded-xl text-xs font-semibold text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-accent"
          asChild
        >
          <Link href="/" target="_blank">
            <Store className="h-4 w-4 text-accent" />
            <span className="flex-1 text-left">View Live Store</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-60" />
          </Link>
        </Button>
        <form action={signOutAdmin} className="contents">
          <Button
            type="submit"
            variant="ghost"
            className="h-10 w-full justify-start gap-2.5 rounded-xl text-xs font-semibold text-primary-foreground/65 hover:bg-red-500/15 hover:text-red-300"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Mobile Sticky Top Header */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-primary-foreground/10 bg-primary px-3 py-2 text-primary-foreground shadow-sm lg:hidden">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open menu"
              className="h-10 w-10 rounded-xl text-primary-foreground hover:bg-primary-foreground/10 hover:text-accent"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[276px] border-r-0 p-0">
            {sidebarContent}
          </SheetContent>
        </Sheet>

        <Link href="/admin" className="flex items-center gap-2">
          <div className="relative h-12 w-28 overflow-hidden">
            <img
              src={logoUrl}
              alt="alrakib.com"
              className="h-full w-full object-contain"
            />
          </div>
        </Link>

        <Link
          href="/admin/products/new"
          aria-label="Add product"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-xs transition-opacity hover:opacity-90"
        >
          <Plus className="h-4.5 w-4.5" />
        </Link>
      </div>

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[268px] shrink-0 border-r border-primary-foreground/10 shadow-xl lg:block">
          {sidebarContent}
        </aside>

        {/* Main Content Workspace */}
        <main className="min-w-0 flex-1">
          {/* Desktop Sleek Top Bar */}
          <header className="sticky top-0 z-20 hidden border-b border-border/70 bg-background/90 backdrop-blur-md lg:block">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-8 py-3.5">
              {/* Left: Section Breadcrumb */}
              <div className="flex items-center gap-2 text-sm">
                <Link
                  href="/admin"
                  className="font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Admin
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                <span className="text-xs text-muted-foreground">{currentGroup}</span>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                <span className="font-semibold text-foreground">{pageTitle}</span>
              </div>

              {/* Right: Quick Action Controls */}
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Store Live
                </span>
                <Link
                  href="/"
                  target="_blank"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-muted"
                >
                  <Store className="h-3.5 w-3.5 text-muted-foreground" />
                  Visit Store
                </Link>
                <Link
                  href="/admin/products/new"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-bold text-accent-foreground shadow-xs transition-all hover:bg-accent/90"
                >
                  <Plus className="h-4 w-4" />
                  Add Product
                </Link>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
