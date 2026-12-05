import type { Metadata } from "next";
import * as React from "react";
import { getBrandAssets } from "@/lib/services/settings";
import { AdminShell } from "@/components/admin/admin-shell";

// Always render admin layout dynamically so logo and favicon always stay
// 100% synced with the live frontend brand assets from Hostinger MySQL.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const assets = await getBrandAssets();
  const iconUrl = assets.faviconUrl || assets.logoUrl || "/logo.png";

  return {
    title: {
      default: "Admin Panel | alRakib.com",
      template: "%s | alRakib.com Admin",
    },
    description:
      "Store management dashboard for alRakib.com — manage orders, products, categories, customers, courier bookings, and store settings.",
    openGraph: {
      title: "Admin Panel | alRakib.com",
      description:
        "Store management dashboard for alRakib.com.",
      siteName: "alRakib.com",
    },
    robots: {
      index: false,
      follow: false,
    },
    icons: {
      icon: iconUrl,
      shortcut: iconUrl,
      apple: iconUrl,
      other: {
        rel: "icon",
        url: iconUrl,
      },
    },
  };
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const assets = await getBrandAssets();
  const initialLogoUrl = assets.logoUrl || "/logo.png";
  const initialFaviconUrl = assets.faviconUrl || assets.logoUrl || "/logo.png";

  return (
    <AdminShell
      initialLogoUrl={initialLogoUrl}
      initialFaviconUrl={initialFaviconUrl}
    >
      {children}
    </AdminShell>
  );
}
