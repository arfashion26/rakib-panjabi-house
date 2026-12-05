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
      default: "Admin Dashboard — alrakib.com",
      template: "%s | Admin — alrakib.com",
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
