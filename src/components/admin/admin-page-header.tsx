"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface AdminPageHeaderProps {
  badge?: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  stats?: Array<{
    label: string;
    value: string | number;
    tone?: "default" | "gold" | "emerald" | "amber" | "blue" | "red";
  }>;
  className?: string;
}

const toneClasses: Record<string, string> = {
  default: "bg-primary-foreground/10 text-primary-foreground border-primary-foreground/15",
  gold: "bg-accent/20 text-accent border-accent/35",
  emerald: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  amber: "bg-amber-500/20 text-amber-200 border-amber-400/30",
  blue: "bg-sky-500/20 text-sky-200 border-sky-400/30",
  red: "bg-red-500/20 text-red-200 border-red-400/30",
};

/**
 * Unified Executive Page Header for all Admin pages.
 * Matches the flagship Admin Dashboard charcoal + brand-gold visual system.
 */
export function AdminPageHeader({
  badge,
  title,
  description,
  icon,
  actions,
  stats,
  className,
}: AdminPageHeaderProps) {
  return (
    <section
      className={cn(
        "relative mb-6 overflow-hidden rounded-2xl bg-primary px-5 py-5 text-primary-foreground shadow-md sm:px-7 sm:py-6",
        className
      )}
    >
      {/* Ambient gold glow */}
      <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-accent/18 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 left-1/4 h-36 w-36 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          {badge && (
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-accent ring-1 ring-accent/30">
              {badge}
            </span>
          )}
          <div className="flex items-center gap-3">
            {icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/25">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                {title}
              </h1>
              {description && (
                <p className="mt-0.5 text-xs text-primary-foreground/70 sm:text-sm">
                  {description}
                </p>
              )}
            </div>
          </div>

          {stats && stats.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              {stats.map((s) => (
                <span
                  key={s.label}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                    toneClasses[s.tone || "default"]
                  )}
                >
                  <span className="opacity-75">{s.label}:</span>
                  <span className="font-bold">{s.value}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </section>
  );
}
