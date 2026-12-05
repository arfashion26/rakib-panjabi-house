"use client";

import * as React from "react";
import {
  MessageCircle,
  MapPin,
  Clock,
  Search,
  RefreshCw,
  Trash2,
  Loader2,
  Package,
  CheckCircle2,
  PhoneCall,
  UserX,
  StickyNote,
  Save,
  Truck,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatPrice } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { IncompleteOrderRecord } from "@/lib/incomplete-orders";

const STATUS_OPTIONS = [
  { value: "INCOMPLETE", label: "Incomplete", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "CALLED", label: "Called", badge: "bg-sky-50 text-sky-700 border-sky-200" },
  { value: "RECOVERED", label: "Recovered", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "DISMISSED", label: "Dismissed", badge: "bg-muted text-muted-foreground border-border" },
] as const;

function timeAgo(iso: string): string {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  if (isNaN(ms) || ms < 0) return "Just now";
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function buildWhatsAppFollowUpUrl(lead: IncompleteOrderRecord): string {
  const digits = (lead.customer_phone || "").replace(/[^0-9]/g, "");
  const normalized = digits.startsWith("01") ? `88${digits}` : digits;
  const productList = lead.items
    .map((i) => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`)
    .slice(0, 3)
    .join(", ");
  const msg = `Assalamu Alaikum${lead.customer_name ? ` ${lead.customer_name}` : ""}! We noticed you started ordering ${productList || "from alrakib.com"} (${formatPrice(lead.grand_total)}) on alrakib.com. Would you like us to confirm your order for Cash on Delivery?`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
}

export default function AdminIncompleteOrdersPage() {
  const [leads, setLeads] = React.useState<IncompleteOrderRecord[]>([]);
  const [counts, setCounts] = React.useState({
    INCOMPLETE: 0,
    CALLED: 0,
    RECOVERED: 0,
    DISMISSED: 0,
  });
  const [potentialRevenue, setPotentialRevenue] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<string>("INCOMPLETE");
  const [search, setSearch] = React.useState("");
  const [noteDrafts, setNoteDrafts] = React.useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = React.useState<string | null>(null);

  const fetchLeads = React.useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/incomplete-orders", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setLeads(data.leads || []);
        setCounts(
          data.counts || { INCOMPLETE: 0, CALLED: 0, RECOVERED: 0, DISMISSED: 0 }
        );
        setPotentialRevenue(data.potentialRevenue || 0);
        const notes: Record<string, string> = {};
        for (const l of data.leads || []) {
          notes[l.id] = l.admin_note || "";
        }
        setNoteDrafts(notes);
      } else {
        toast.error(data.error || "Failed to load incomplete orders");
      }
    } catch {
      toast.error("Failed to load incomplete orders");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    fetchLeads(false);
  }, [fetchLeads]);

  async function updateStatus(id: string, status: string) {
    try {
      const res = await fetch("/api/admin/incomplete-orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Marked as ${status.toLowerCase()}`);
        fetchLeads(false);
      } else {
        toast.error(data.error || "Failed to update status");
      }
    } catch {
      toast.error("Failed to update status");
    }
  }

  async function saveNote(id: string) {
    setSavingNoteId(id);
    try {
      const res = await fetch("/api/admin/incomplete-orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, admin_note: noteDrafts[id] || "" }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Follow-up note saved");
        fetchLeads(false);
      } else {
        toast.error(data.error || "Failed to save note");
      }
    } catch {
      toast.error("Failed to save note");
    } finally {
      setSavingNoteId(null);
    }
  }

  async function deleteLead(id: string) {
    if (!confirm("Delete this incomplete checkout record?")) return;
    try {
      const res = await fetch(`/api/admin/incomplete-orders?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Record deleted");
        fetchLeads(false);
      } else {
        toast.error(data.error || "Failed to delete");
      }
    } catch {
      toast.error("Failed to delete");
    }
  }

  const filtered = leads.filter((lead) => {
    if (statusFilter !== "ALL" && lead.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${lead.customer_name || ""} ${lead.customer_phone || ""} ${lead.address || ""} ${lead.items.map((i) => i.name).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div>
      <AdminPageHeader
        badge="Lead Recovery"
        title="Incomplete Orders"
        description="Customers who entered their delivery info on checkout but didn't finish ordering — call or WhatsApp to recover sales"
        icon={<UserX className="h-5 w-5" />}
        stats={[
          { label: "Incomplete", value: counts.INCOMPLETE, tone: "amber" },
          { label: "Called", value: counts.CALLED, tone: "blue" },
          { label: "Recovered", value: counts.RECOVERED, tone: "emerald" },
          { label: "Potential", value: formatPrice(potentialRevenue), tone: "gold" },
        ]}
        actions={
          <Button
            onClick={() => fetchLeads(true)}
            disabled={refreshing}
            className="h-10 rounded-xl bg-accent px-4 text-xs font-bold text-accent-foreground shadow-sm hover:bg-accent/90"
          >
            <RefreshCw className={cn("mr-1.5 h-4 w-4", refreshing && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      {/* Filter Pills + Search */}
      <div className="mb-6 space-y-3 rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { value: "INCOMPLETE", label: "Incomplete", count: counts.INCOMPLETE },
            { value: "CALLED", label: "Called", count: counts.CALLED },
            { value: "RECOVERED", label: "Recovered", count: counts.RECOVERED },
            { value: "DISMISSED", label: "Dismissed", count: counts.DISMISSED },
            { value: "ALL", label: "All Leads", count: leads.length },
          ].map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                  active
                    ? "bg-primary text-accent shadow-xs"
                    : "border border-border/80 bg-muted/35 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                    active ? "bg-accent/20 text-accent" : "bg-background text-muted-foreground"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative max-w-md pt-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by customer name, phone, address, or product..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 rounded-xl pl-10"
          />
        </div>
      </div>

      {/* Leads List */}
      {loading ? (
        <div className="rounded-2xl border border-border/70 bg-card py-16 text-center shadow-xs">
          <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-accent-text" />
          <p className="text-sm text-muted-foreground">Loading incomplete orders...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center shadow-xs">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-500/60" />
          <p className="text-sm font-semibold text-foreground">
            {search ? "No matching incomplete orders" : "No incomplete orders in this tab"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Whenever a customer fills in their phone or address on /checkout without submitting,
            their details and cart items will automatically appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((lead) => {
            const statusMeta =
              STATUS_OPTIONS.find((s) => s.value === lead.status) || STATUS_OPTIONS[0];
            const hasPhone = !!lead.customer_phone;
            const waUrl = hasPhone ? buildWhatsAppFollowUpUrl(lead) : "";

            return (
              <div
                key={lead.id}
                className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs transition-all hover:shadow-md"
              >
                {/* Top Lead Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/25 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
                        statusMeta.badge
                      )}
                    >
                      {statusMeta.label}
                    </span>
                    <span className="text-sm font-bold text-foreground">
                      {lead.customer_name || "Unnamed Customer"}
                    </span>
                    {lead.customer_phone && (
                      <span className="rounded-lg bg-primary/10 px-2.5 py-0.5 font-mono text-xs font-bold text-foreground">
                        {lead.customer_phone}
                      </span>
                    )}
                    {lead.converted_order_number && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        Order #{lead.converted_order_number}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      {timeAgo(lead.updated_at)}
                    </span>
                    <span className="text-base font-extrabold text-foreground">
                      {formatPrice(lead.grand_total)}
                    </span>
                  </div>
                </div>

                {/* Main Lead Body */}
                <div className="grid gap-5 p-5 lg:grid-cols-12">
                  {/* Left: Customer Contact & Address (5 cols) */}
                  <div className="space-y-3 lg:col-span-5">
                    <div className="space-y-2 text-xs text-muted-foreground">
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" />
                        <span className="text-foreground">
                          {lead.address || (
                            <span className="italic text-muted-foreground">No address typed yet</span>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4 shrink-0 text-accent-text" />
                        <span>
                          {lead.area === "outside_dhaka" ? "Outside Dhaka" : "Inside Dhaka"} (
                          {formatPrice(lead.delivery_charge)})
                        </span>
                      </div>
                      {lead.note && (
                        <div className="flex items-start gap-2 rounded-lg bg-amber-50/70 p-2 text-amber-900">
                          <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>Customer note: {lead.note}</span>
                        </div>
                      )}
                    </div>

                    {/* 1-Click Recovery Action Buttons */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {hasPhone && (
                        <>
                          <a
                            href={`tel:${lead.customer_phone}`}
                            onClick={() => {
                              if (lead.status === "INCOMPLETE") {
                                updateStatus(lead.id, "CALLED");
                              }
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-bold text-accent-foreground shadow-2xs transition-all hover:bg-accent/90"
                          >
                            <PhoneCall className="h-3.5 w-3.5" />
                            Call Customer
                          </a>
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              if (lead.status === "INCOMPLETE") {
                                updateStatus(lead.id, "CALLED");
                              }
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 text-xs font-bold text-white shadow-2xs transition-all hover:bg-[#1ebe5d]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp Follow-Up
                          </a>
                        </>
                      )}
                    </div>

                    {/* Follow-Up Admin Note + Status Controls */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <Select
                        value={lead.status}
                        onValueChange={(val) => updateStatus(lead.id, val)}
                      >
                        <SelectTrigger className="h-9 w-36 rounded-xl text-xs font-semibold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <div className="flex min-w-[180px] flex-1 items-center gap-1.5">
                        <Input
                          value={noteDrafts[lead.id] ?? ""}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [lead.id]: e.target.value }))
                          }
                          placeholder="Add follow-up note..."
                          className="h-9 rounded-xl text-xs"
                        />
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-9 w-9 shrink-0 rounded-xl"
                          disabled={savingNoteId === lead.id}
                          onClick={() => saveNote(lead.id)}
                          title="Save note"
                        >
                          {savingNoteId === lead.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Save className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-9 w-9 shrink-0 rounded-xl text-muted-foreground hover:bg-red-50 hover:text-red-600"
                          onClick={() => deleteLead(lead.id)}
                          title="Delete lead"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Right: Cart Items Customer Left Behind (7 cols) */}
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 lg:col-span-7">
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Items in Cart ({lead.items.length})
                    </p>
                    <div className="space-y-2">
                      {lead.items.map((item, idx) => (
                        <div
                          key={`${lead.id}-${idx}`}
                          className="flex items-center gap-3 rounded-xl bg-card p-2 shadow-2xs"
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-white">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-4 w-4 text-muted-foreground/40" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-foreground">
                              {item.name}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                              <span>Qty: {item.quantity}</span>
                              {item.selectedSize && <span>Size: {item.selectedSize}</span>}
                              {item.selectedColor && <span>Color: {item.selectedColor}</span>}
                              {item.sku && <span className="font-mono">{item.sku}</span>}
                            </div>
                          </div>
                          <span className="shrink-0 text-xs font-bold text-foreground">
                            {formatPrice((item.discountPrice ?? item.price) * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
