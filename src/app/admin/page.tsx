"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Clock,
  DollarSign,
  Home,
  Layers,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingUp,
  Truck,
  Users,
  UserX,
  XCircle,
} from "lucide-react";
import { formatPrice } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface DayPoint {
  date: string;
  label: string;
  orders: number;
  revenue: number;
}

interface RecentOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  grand_total: number;
  status: string;
  payment_status?: string;
  payment_method?: string;
  placed_at?: string;
  created_at?: string;
}

interface SpotlightProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  discount_price: number | null;
  thumbnail: string | null;
}

interface DashboardData {
  totalRevenue: number;
  pendingRevenue: number;
  todayRevenue: number;
  todayOrders: number;
  totalOrders: number;
  totalAllOrders: number;
  totalCustomers: number;
  totalProducts: number;
  totalCategories: number;
  incompleteOrdersCount?: number;
  incompletePotentialRevenue?: number;
  statusCounts: Record<string, number>;
  last7Days: DayPoint[];
  recentOrders: RecentOrder[];
  recentProducts: SpotlightProduct[];
}

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  CONFIRMED: "bg-sky-50 text-sky-700 border-sky-200",
  PROCESSING: "bg-blue-50 text-blue-700 border-blue-200",
  SHIPPED: "bg-violet-50 text-violet-700 border-violet-200",
  DELIVERED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
  FAILED: "bg-red-50 text-red-700 border-red-200",
};

export default function AdminDashboard() {
  const [data, setData] = React.useState<DashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState("");
  const [chartMode, setChartMode] = React.useState<"revenue" | "orders">("revenue");

  const fetchData = React.useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      const result = await res.json();
      if (result.success) {
        setData(result.data);
        setError("");
      } else {
        setError(result.error || "Failed to load dashboard data");
      }
    } catch {
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    fetchData(false);
  }, [fetchData]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-36 animate-pulse rounded-2xl bg-primary/15" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-card border border-border/60" />
          ))}
        </div>
        <div className="flex items-center justify-center py-8 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent-text" />
          <span className="text-sm font-medium">Loading store analytics...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10">
            <AlertCircle className="h-7 w-7 text-red-500" />
          </div>
          <p className="text-base font-bold text-foreground">Dashboard data unavailable</p>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          <Button
            onClick={() => fetchData(true)}
            className="mt-4 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90"
            size="sm"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const pendingCount = data.statusCounts?.PENDING || 0;
  const processingCount =
    (data.statusCounts?.CONFIRMED || 0) + (data.statusCounts?.PROCESSING || 0);
  const shippedCount = data.statusCounts?.SHIPPED || 0;
  const deliveredCount = data.statusCounts?.DELIVERED || 0;
  const cancelledCount = data.statusCounts?.CANCELLED || 0;
  const totalForBar = Math.max(data.totalAllOrders || 0, 1);

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const stats = [
    {
      label: "Collected Revenue",
      value: formatPrice(data.totalRevenue || 0),
      sub:
        data.pendingRevenue > 0
          ? `${formatPrice(data.pendingRevenue)} pending COD`
          : "All active orders settled",
      icon: DollarSign,
      accentRing: "hover:border-emerald-400/60",
      iconBg: "bg-emerald-500/12 text-emerald-600",
      pillBg: "bg-emerald-50 text-emerald-700",
      link: "/admin/orders",
    },
    {
      label: "Total Orders",
      value: String(data.totalOrders || 0),
      sub:
        pendingCount > 0
          ? `${pendingCount} pending · ${data.todayOrders} today`
          : `${data.todayOrders} placed today`,
      icon: ShoppingCart,
      accentRing: "hover:border-blue-400/60",
      iconBg: "bg-blue-500/12 text-blue-600",
      pillBg: "bg-blue-50 text-blue-700",
      link: "/admin/orders",
    },
    {
      label: "Customers",
      value: String(data.totalCustomers || 0),
      sub: "Registered store accounts",
      icon: Users,
      accentRing: "hover:border-violet-400/60",
      iconBg: "bg-violet-500/12 text-violet-600",
      pillBg: "bg-violet-50 text-violet-700",
      link: "/admin/customers",
    },
    {
      label: "Active Products",
      value: String(data.totalProducts || 0),
      sub: `Across ${data.totalCategories || 0} categories`,
      icon: Package,
      accentRing: "hover:border-accent",
      iconBg: "bg-accent/20 text-accent-text",
      pillBg: "bg-accent/15 text-foreground",
      link: "/admin/products",
    },
  ];

  const chartSeries = data.last7Days || [];
  const maxChartVal = Math.max(
    ...chartSeries.map((d) => (chartMode === "revenue" ? d.revenue : d.orders)),
    1
  );
  const weekTotalRevenue = chartSeries.reduce((s, d) => s + d.revenue, 0);
  const weekTotalOrders = chartSeries.reduce((s, d) => s + d.orders, 0);

  const fulfillmentRows = [
    {
      label: "Pending",
      count: pendingCount,
      icon: Clock,
      barColor: "bg-amber-400",
      badgeColor: "bg-amber-50 text-amber-700",
    },
    {
      label: "Confirmed & Processing",
      count: processingCount,
      icon: Sparkles,
      barColor: "bg-blue-500",
      badgeColor: "bg-blue-50 text-blue-700",
    },
    {
      label: "Shipped",
      count: shippedCount,
      icon: Truck,
      barColor: "bg-violet-500",
      badgeColor: "bg-violet-50 text-violet-700",
    },
    {
      label: "Delivered",
      count: deliveredCount,
      icon: CheckCircle2,
      barColor: "bg-emerald-500",
      badgeColor: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Cancelled",
      count: cancelledCount,
      icon: XCircle,
      barColor: "bg-red-400",
      badgeColor: "bg-red-50 text-red-700",
    },
  ];

  const quickActions = [
    {
      label: "Add Product",
      desc: "List new item",
      icon: Plus,
      href: "/admin/products/new",
      highlight: true,
    },
    {
      label: "Orders",
      desc: `${pendingCount} pending`,
      icon: ShoppingCart,
      href: "/admin/orders",
    },
    {
      label: "Incomplete",
      desc: `${data.incompleteOrdersCount || 0} leads`,
      icon: UserX,
      href: "/admin/incomplete-orders",
    },
    {
      label: "Categories",
      desc: `${data.totalCategories} active`,
      icon: Layers,
      href: "/admin/categories",
    },
    {
      label: "Homepage",
      desc: "Banners & hero",
      icon: Home,
      href: "/admin/homepage",
    },
    {
      label: "Settings",
      desc: "Logo & store",
      icon: Settings,
      href: "/admin/settings",
    },
  ];

  return (
    <div className="space-y-6">
      {/* ===== Executive Welcome Hero Banner ===== */}
      <section className="relative overflow-hidden rounded-2xl bg-primary px-6 py-6 text-primary-foreground shadow-lg sm:px-8 sm:py-7">
        {/* Ambient gold glow accents */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-accent/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-accent ring-1 ring-accent/30">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Live Store Control
              </span>
              <span className="text-xs text-primary-foreground/60">{todayFormatted}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back to <span className="text-accent">alrakib.com</span>
            </h1>
            <p className="mt-1 text-xs text-primary-foreground/75 sm:text-sm">
              Today: <strong className="text-primary-foreground">{data.todayOrders} orders</strong>{" "}
              ({formatPrice(data.todayRevenue)}) ·{" "}
              <strong className="text-accent">{pendingCount} pending</strong> awaiting confirmation
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              size="sm"
              className="h-10 rounded-xl bg-accent px-4 text-xs font-bold text-accent-foreground shadow-sm hover:bg-accent/90"
              asChild
            >
              <Link href="/admin/products/new">
                <Plus className="mr-1.5 h-4 w-4" />
                Add New Product
              </Link>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-10 rounded-xl border border-primary-foreground/20 bg-primary-foreground/5 px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-foreground/15 hover:text-accent"
              asChild
            >
              <Link href="/admin/orders">
                <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
                Manage Orders
              </Link>
            </Button>
            {(data.incompleteOrdersCount || 0) > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="h-10 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 text-xs font-bold text-amber-200 hover:bg-amber-500/25 hover:text-white"
                asChild
              >
                <Link href="/admin/incomplete-orders">
                  <UserX className="mr-1.5 h-3.5 w-3.5" />
                  {data.incompleteOrdersCount} Incomplete
                </Link>
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              onClick={() => fetchData(true)}
              disabled={refreshing}
              aria-label="Refresh dashboard"
              className="h-10 w-10 rounded-xl border border-primary-foreground/15 bg-primary-foreground/5 text-primary-foreground/80 hover:bg-primary-foreground/15 hover:text-accent"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            </Button>
          </div>
        </div>
      </section>

      {/* ===== 4 Flagship KPI Stat Cards ===== */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.link}
            className={cn(
              "group relative flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
              stat.accentRing
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
                  stat.iconBg
                )}
              >
                <stat.icon className="h-5 w-5" />
              </div>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted/70 text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-accent">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {stat.label}
              </p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-[26px]">
                {stat.value}
              </p>
              <p className="mt-1.5 text-xs font-medium text-muted-foreground">{stat.sub}</p>
            </div>
          </Link>
        ))}
      </section>

      {/* ===== Analytics & Fulfillment Row ===== */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* 7-Day Activity Bar Chart (7 cols) */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4.5 w-4.5 text-accent-text" />
                <h2 className="text-base font-bold text-foreground">7-Day Store Activity</h2>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {chartMode === "revenue"
                  ? `Last 7 days total: ${formatPrice(weekTotalRevenue)}`
                  : `Last 7 days total: ${weekTotalOrders} orders`}
              </p>
            </div>

            {/* Chart Mode Toggle */}
            <div className="inline-flex rounded-xl border border-border bg-muted/50 p-1">
              <button
                type="button"
                onClick={() => setChartMode("revenue")}
                className={cn(
                  "rounded-lg px-3 py-1 text-xs font-semibold transition-all",
                  chartMode === "revenue"
                    ? "bg-primary text-accent shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Revenue
              </button>
              <button
                type="button"
                onClick={() => setChartMode("orders")}
                className={cn(
                  "rounded-lg px-3 py-1 text-xs font-semibold transition-all",
                  chartMode === "orders"
                    ? "bg-primary text-accent shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Orders
              </button>
            </div>
          </div>

          {/* Pure CSS Bar Chart */}
          <div className="mt-6 grid h-48 grid-cols-7 items-end gap-2 sm:gap-3">
            {chartSeries.map((day, idx) => {
              const val = chartMode === "revenue" ? day.revenue : day.orders;
              const pct = val > 0 ? Math.max(12, Math.round((val / maxChartVal) * 100)) : 4;
              const isToday = idx === chartSeries.length - 1;
              return (
                <div
                  key={day.date}
                  className="group flex h-full flex-col items-center justify-end gap-2"
                >
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    {/* Value tooltip on hover or when non-zero */}
                    <span className="pointer-events-none absolute -top-6 whitespace-nowrap rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-accent opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                      {chartMode === "revenue" ? formatPrice(day.revenue) : `${day.orders} ord`}
                    </span>
                    <div
                      style={{ height: `${pct}%` }}
                      className={cn(
                        "w-full max-w-[40px] rounded-t-xl transition-all duration-300",
                        val === 0
                          ? "bg-muted"
                          : isToday
                            ? "bg-accent shadow-sm ring-1 ring-accent-foreground/15"
                            : "bg-primary/80 group-hover:bg-primary"
                      )}
                    />
                  </div>
                  <div className="text-center">
                    <p
                      className={cn(
                        "text-[11px] font-semibold",
                        isToday ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {day.label}
                    </p>
                    <p className="text-[10px] text-muted-foreground/70">
                      {chartMode === "revenue"
                        ? day.revenue > 0
                          ? `৳${Math.round(day.revenue / 1000 * 10) / 10}k`
                          : "—"
                        : day.orders}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Fulfillment Breakdown (5 cols) */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground">Order Pipeline</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Status breakdown across {data.totalAllOrders || 0} orders
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline"
            >
              Details
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 space-y-3.5">
            {fulfillmentRows.map((row) => {
              const pct = Math.round((row.count / totalForBar) * 100);
              return (
                <Link
                  key={row.label}
                  href="/admin/orders"
                  className="group block rounded-xl p-1.5 transition-colors hover:bg-muted/40"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 font-semibold text-foreground">
                      <row.icon className="h-3.5 w-3.5 text-muted-foreground" />
                      {row.label}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-bold",
                        row.badgeColor
                      )}
                    >
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      style={{ width: `${Math.max(pct, row.count > 0 ? 4 : 0)}%` }}
                      className={cn("h-full rounded-full transition-all duration-300", row.barColor)}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== Operations Row: Recent Orders + Quick Actions & Catalog Spotlight ===== */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Recent Orders (8 cols) */}
        <div className="rounded-2xl border border-border/70 bg-card shadow-xs lg:col-span-8">
          <div className="flex items-center justify-between border-b border-border/70 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-bold text-foreground">Recent Orders</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Latest customer orders placed on alrakib.com
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-accent"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="p-2 sm:p-3">
            {data.recentOrders && data.recentOrders.length > 0 ? (
              <div className="divide-y divide-border/50">
                {data.recentOrders.map((order) => {
                  const placedDate = order.placed_at || order.created_at;
                  return (
                    <Link
                      key={order.id}
                      href="/admin/orders"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted/45"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-foreground">
                          <ShoppingCart className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-bold text-foreground">
                              {order.order_number}
                            </p>
                            {order.payment_method && (
                              <span className="hidden rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground sm:inline-block">
                                {order.payment_method}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {order.customer_name} · {order.customer_phone}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:gap-4">
                        {placedDate && (
                          <span className="hidden text-[11px] text-muted-foreground md:inline">
                            {new Date(placedDate).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        )}
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-foreground">
                            {formatPrice(order.grand_total)}
                          </p>
                          <span
                            className={cn(
                              "mt-0.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold",
                              statusStyles[order.status] ||
                                "border-border bg-muted text-muted-foreground"
                            )}
                          >
                            {order.status}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="py-14 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
                  <ShoppingCart className="h-6 w-6 text-muted-foreground/45" />
                </div>
                <p className="text-sm font-semibold text-foreground">No orders yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  New customer orders will appear here in real time.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Rail: Quick Actions + Latest Catalog Spotlight (4 cols) */}
        <div className="space-y-6 lg:col-span-4">
          {/* Quick Actions 2x3 Tile Grid */}
          <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
            <h2 className="text-base font-bold text-foreground">Quick Actions</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Jump straight to daily tasks</p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {quickActions.map((action) => (
                <Link
                  key={action.label}
                  href={action.href}
                  className={cn(
                    "group flex flex-col gap-2 rounded-xl border p-3 transition-all hover:-translate-y-0.5",
                    action.highlight
                      ? "border-accent bg-accent/15 hover:bg-accent/25"
                      : "border-border/70 bg-muted/25 hover:border-primary/40 hover:bg-muted/50"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                      action.highlight
                        ? "bg-primary text-accent"
                        : "bg-card text-foreground shadow-2xs group-hover:bg-primary group-hover:text-accent"
                    )}
                  >
                    <action.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">{action.label}</p>
                    <p className="text-[10px] text-muted-foreground">{action.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Latest Products Spotlight */}
          {data.recentProducts && data.recentProducts.length > 0 && (
            <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-foreground">Latest Products</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">Recently added items</p>
                </div>
                <Link
                  href="/admin/products"
                  className="text-xs font-semibold text-accent-text hover:underline"
                >
                  Manage
                </Link>
              </div>

              <div className="mt-4 space-y-2.5">
                {data.recentProducts.map((p) => (
                  <Link
                    key={p.id}
                    href="/admin/products"
                    className="group flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-muted/45"
                  >
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-white">
                      {p.thumbnail ? (
                        <img
                          src={p.thumbnail}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-muted">
                          <Package className="h-4 w-4 text-muted-foreground/40" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground group-hover:text-accent-text">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{p.sku}</p>
                    </div>
                    <p className="shrink-0 text-xs font-bold text-foreground">
                      {formatPrice(p.discount_price ?? p.price)}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Storefront Link Banner */}
          <div className="overflow-hidden rounded-2xl border border-accent/35 bg-gradient-to-br from-accent/15 via-accent/8 to-transparent p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-accent">
                <Store className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground">alrakib.com Storefront</p>
                <p className="text-[11px] text-muted-foreground">Always Open (24/7) · Accepting Orders</p>
              </div>
              <Link
                href="/"
                target="_blank"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-accent transition-transform hover:scale-105"
                aria-label="Open live store"
              >
                <TrendingUp className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
