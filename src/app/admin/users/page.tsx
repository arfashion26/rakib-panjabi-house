"use client";

import * as React from "react";
import { Shield, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AdminUserManager } from "@/components/admin/user-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";

export default function AdminUsersPage() {
  return (
    <div>
      <AdminPageHeader
        badge="Access Control"
        title="Users & Roles"
        description="Create staff members or admins with limited or full access, update roles, and manage passwords"
        icon={<Shield className="h-5 w-5" />}
        actions={
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="h-9 rounded-xl border border-primary-foreground/20 bg-primary-foreground/5 px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-foreground/15 hover:text-accent"
          >
            <Link href="/admin">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Dashboard
            </Link>
          </Button>
        }
      />

      {/* Quick access role cards */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
          <div className="mb-1.5 inline-flex rounded-full bg-accent/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-text">
            Admin
          </div>
          <p className="text-sm font-bold text-foreground">Full Access</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Everything: products, orders, customers, settings, AND user creation.
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
          <div className="mb-1.5 inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
            Manager
          </div>
          <p className="text-sm font-bold text-foreground">Limited Access</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Products, categories, orders, blog. No settings or user management.
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
          <div className="mb-1.5 inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Staff
          </div>
          <p className="text-sm font-bold text-foreground">Orders Only</p>
          <p className="mt-1 text-xs text-muted-foreground">
            View and manage orders. No access to products, settings, or users.
          </p>
        </div>
      </div>

      <AdminUserManager />
    </div>
  );
}
