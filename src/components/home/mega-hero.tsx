"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface HeroSlide {
  id: string;
  image: string;
  mobileImage?: string;
  title?: string;
  subtitle?: string;
  link?: string;
  buttonText?: string;
  align?: "left" | "center" | "right";
}

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  parent_id?: string | null;
}

interface MegaHeroProps {
  slides: HeroSlide[];
  categories: CategoryItem[];
  announcement?: { text: string; enabled: boolean };
}

export function MegaHero({ slides, categories, announcement }: MegaHeroProps) {
  const router = useRouter();
  const [current, setCurrent] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [suggestions, setSuggestions] = React.useState<Array<{id: string; name: string; slug: string; image?: string | null; price: number}>>([]);
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [hoveredCategory, setHoveredCategory] = React.useState<string | null>(null);
  // Ref for delayed-close: prevents the dropdown from snapping shut when the
  // mouse briefly passes through the gap between the trigger and the panel.
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Refs for measuring each category trigger + the bar container, so the
  // dropdown panel can open directly under the hovered item (aligned to its
  // left edge) instead of spanning the full width from the left of the bar.
  const barRef = React.useRef<HTMLDivElement | null>(null);
  const itemRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  // Left offset (px) of the hovered trigger, relative to the bar. The panel
  // is absolutely positioned with this value so it tracks the trigger.
  const [panelLeft, setPanelLeft] = React.useState(0);
  // Whether the panel is anchored from the right (when the trigger sits in
  // the right half of the bar) so it stays on screen instead of overflowing.
  const [panelAnchorRight, setPanelAnchorRight] = React.useState(false);
  const [panelRight, setPanelRight] = React.useState(0);
  // Viewport width, used to keep the panel from overflowing the right edge.
  const [panelMaxWidth, setPanelMaxWidth] = React.useState(360);

  // Per-category "View More" expansion. When a category has more than
  // SUB_LIMIT sub-categories, only the first SUB_LIMIT are shown until the
  // user clicks "View More".
  const [expandedCats, setExpandedCats] = React.useState<Set<string>>(new Set());
  // Max sub-categories shown before a "View More" button appears.
  const SUB_LIMIT = 10;

  const openCategory = React.useCallback((id: string) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setHoveredCategory(id);

    // Compute the panel position relative to the category bar so it opens
    // directly beneath the hovered category. If the category sits in the
    // right half of the bar, align the panel's right edge to the trigger's
    // right edge (keeps it on screen); otherwise align left edges.
    const trigger = itemRefs.current[id];
    const bar = barRef.current;
    if (trigger && bar) {
      const t = trigger.getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      const triggerLeft = t.left - b.left;
      const triggerRight = t.right - b.left;
      // Leave a little breathing room on either side.
      if (triggerLeft + t.width / 2 > b.width / 2) {
        setPanelAnchorRight(true);
        setPanelRight(Math.max(0, b.width - triggerRight));
        setPanelMaxWidth(Math.max(240, triggerLeft + t.width));
      } else {
        setPanelAnchorRight(false);
        setPanelLeft(Math.max(0, triggerLeft));
        setPanelMaxWidth(Math.max(240, b.width - triggerLeft));
      }
    }
  }, []);

  const scheduleClose = React.useCallback(() => {
    // Cancel any pending open first
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    // Delay the close so brief excursions (gap between trigger and panel,
    // accidental mouse-out for a few ms) don't dismiss the dropdown.
    closeTimerRef.current = setTimeout(() => {
      setHoveredCategory(null);
      closeTimerRef.current = null;
    }, 150);
  }, []);

  // Reset "View More" expansion whenever the hovered category changes, so
  // each fresh open starts at the first SUB_LIMIT items.
  React.useEffect(() => {
    setExpandedCats(new Set());
  }, [hoveredCategory]);

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const total = slides.length;

  const mainCategories = categories.filter((c) => !c.parent_id);
  const subCategories = categories.filter((c) => c.parent_id);

  React.useEffect(() => {
    if (total <= 1) return;
    const id = setInterval(() => {
      setCurrent((p) => (p + 1) % total);
    }, 5000);
    return () => clearInterval(id);
  }, [total]);

  const goNext = React.useCallback(() => {
    if (total === 0) return;
    setCurrent((p) => (p + 1) % total);
  }, [total]);
  const goPrev = React.useCallback(() => {
    if (total === 0) return;
    setCurrent((p) => (p - 1 + total) % total);
  }, [total]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim();
    if (q) router.push(`/shop?q=${encodeURIComponent(q)}`);
    else router.push("/shop");
    setShowSuggestions(false);
  }

  // Auto-suggest: fetch matching products as user types (500ms debounce)
  React.useEffect(() => {
    if (!search.trim() || search.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search-suggest?q=${encodeURIComponent(search.trim())}&limit=6`);
        const data = await res.json();
        if (data.success && data.products) {
          setSuggestions(data.products);
          setShowSuggestions(true);
        } else {
          setSuggestions([]);
          setShowSuggestions(false);
        }
      } catch {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Get sub-categories for the hovered category
  const activeSubs = hoveredCategory
    ? subCategories.filter((s) => s.parent_id === hoveredCategory)
    : [];
  const activeCat = mainCategories.find((c) => c.id === hoveredCategory);

  return (
    <section className="relative bg-white">
      {/* Category bar — horizontal, below header.
          The entire bar + dropdown panel is wrapped in a single hover zone
          so the dropdown stays open while the mouse travels from the trigger
          to the panel (no gap-induced close). */}
      <div
        className="relative z-30 border-b border-border bg-white"
        onMouseLeave={scheduleClose}
      >
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div
            ref={barRef}
            className="flex items-center gap-0.5 overflow-x-auto py-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-1"
          >
            <Link
              href="/shop"
              className="shrink-0 rounded-md px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-primary hover:bg-accent hover:text-accent-foreground sm:px-3 sm:text-sm"
            >
              All
            </Link>

            {mainCategories.map((cat) => {
              const subs = subCategories.filter((s) => s.parent_id === cat.id);
              return (
                <div
                  key={cat.id}
                  ref={(el) => { itemRefs.current[cat.id] = el; }}
                  className="shrink-0"
                  onMouseEnter={() => openCategory(cat.id)}
                >
                  <Link
                    href={`/shop/${cat.slug}`}
                    className={cn(
                      "flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm",
                      hoveredCategory === cat.id
                        ? "bg-accent text-accent-foreground"
                        : "text-primary hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    {cat.name}
                    {subs.length > 0 && (
                      <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    )}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dropdown — rendered INSIDE the category bar container (z-30),
            not inside the slider. Uses absolute positioning so it floats
            above the slider without being clipped.

            Position: anchored directly under the hovered category trigger
            (left or right aligned depending on which half of the bar the
            trigger sits in) instead of spanning the full bar width.

            A transparent "bridge" div fills the vertical gap between the
            trigger row and the visible panel, so the mouse can travel
            between them without leaving the hover zone. */}
        {activeSubs.length > 0 && activeCat && (
          <div
            className="pointer-events-auto absolute top-full z-50"
            style={{
              left: panelAnchorRight ? "auto" : panelLeft,
              right: panelAnchorRight ? panelRight : "auto",
              maxWidth: panelMaxWidth,
            }}
            onMouseEnter={() => openCategory(activeCat.id)}
            onMouseLeave={scheduleClose}
          >
            {/* Invisible bridge — covers the gap between the bottom of the
                category bar and the top of the visible panel, so the mouse
                never leaves the hover zone while travelling down. */}
            <div className="h-4 w-full" aria-hidden="true" />
            <div className="w-fit min-w-[240px] max-w-[340px] rounded-xl border border-gray-200 bg-white/95 py-2 shadow-2xl backdrop-blur-xl">
              <div className="px-4 py-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {activeCat.name}
                </p>
              </div>
              <div className="max-h-[60vh] overflow-y-auto">
                {(expandedCats.has(activeCat.id)
                  ? activeSubs
                  : activeSubs.slice(0, SUB_LIMIT)
                ).map((sub) => (
                  <Link
                    key={sub.id}
                    href={`/shop/${sub.slug}`}
                    className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    {sub.image && (
                      <img
                        src={sub.image}
                        alt=""
                        className="h-5 w-5 rounded-full object-cover ring-1 ring-black/5"
                      />
                    )}
                    {sub.name}
                  </Link>
                ))}
                {activeSubs.length > SUB_LIMIT && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedCats((prev) => {
                        const next = new Set(prev);
                        if (next.has(activeCat.id)) next.delete(activeCat.id);
                        else next.add(activeCat.id);
                        return next;
                      })
                    }
                    className="flex w-full items-center justify-center gap-1 rounded-lg px-4 py-2 text-xs font-semibold text-accent-text transition-colors hover:bg-accent/10"
                  >
                    {expandedCats.has(activeCat.id) ? (
                      <>
                        Show less
                        <ChevronDown className="h-3.5 w-3.5 rotate-180" />
                      </>
                    ) : (
                      <>
                        View {activeSubs.length - SUB_LIMIT} more
                        <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Search bar — mobile only.
          Gap above (pt-4) and below (pb-4) separates it from the
          category bar and slider. Shows product suggestions as user types. */}
      <form onSubmit={handleSearch} className="relative mx-auto max-w-7xl px-4 pt-4 pb-4 sm:px-6 lg:hidden">
        <div className="relative">
          <div className="flex h-14 items-stretch rounded-xl border border-gray-200 shadow-lg overflow-hidden">
            <div className="relative flex flex-1 items-stretch">
              <Search className="pointer-events-none absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Search for products..."
                className="h-full w-full border-0 bg-white pl-12 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
                aria-label="Search products"
              />
            </div>
            <button
              type="submit"
              className="flex h-full items-center gap-2 bg-primary px-6 text-sm font-semibold uppercase tracking-wider text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
          </div>

          {/* Suggestions dropdown — shows matching products */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-[300px] overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-2xl">
              {suggestions.map((item) => (
                <Link
                  key={item.id}
                  href={`/product/${item.slug}`}
                  className="flex items-center gap-3 border-b border-gray-50 px-4 py-2.5 transition-colors last:border-0 hover:bg-accent/10"
                >
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="h-10 w-10 shrink-0 rounded-md object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gray-100 text-[10px] font-bold text-gray-400">
                      RPH
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">{item.name}</p>
                    <p className="text-xs text-gray-500">৳{item.price}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-gray-300" />
                </Link>
              ))}
              {/* View all results */}
              <button
                onClick={() => {
                  router.push(`/shop?q=${encodeURIComponent(search.trim())}`);
                  setShowSuggestions(false);
                }}
                className="block w-full bg-gray-50 px-4 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-primary hover:bg-accent/10"
              >
                View all results for "{search}"
              </button>
            </div>
          )}
        </div>
      </form>

      {/* Slider — z-0 so dropdown (z-50) appears above */}
      <div className="relative z-0 mx-auto max-w-7xl px-0 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden sm:rounded-lg border border-border/60 bg-muted">
          {total === 0 ? (
            <div className="flex aspect-[2/1] items-center justify-center bg-gradient-to-br from-primary via-primary to-primary/80 text-center text-primary-foreground/70">
              <div>
                <p className="text-sm font-medium">No hero slides yet</p>
                <p className="mt-1 text-xs">Add slides from Admin → Homepage</p>
              </div>
            </div>
          ) : (
            <div className="relative aspect-[2/1]">
              {slides.map((slide, idx) => {
                const slideLink = slide.link || "#";
                return (
                  <Link
                    key={slide.id || idx}
                    href={slideLink}
                    className={cn(
                      "absolute inset-0 block transition-opacity duration-700 ease-in-out",
                      idx === current ? "opacity-100" : "opacity-0 pointer-events-none"
                    )}
                  >
                    <img
                      src={slide.image || slide.mobileImage}
                      alt={slide.title || `Slide ${idx + 1}`}
                      className="h-full w-full object-cover"
                      loading={idx === 0 ? "eager" : "lazy"}
                      fetchPriority={idx === 0 ? "high" : "low"}
                      decoding="async"
                    />

                    {(slide.title || slide.subtitle) && (
                      <div
                        className={cn(
                          "absolute inset-0 flex flex-col justify-end p-4 sm:p-6 lg:p-10",
                          slide.align === "right" && "items-end text-right",
                          slide.align === "center" && "items-center text-center",
                          (!slide.align || slide.align === "left") && "items-start"
                        )}
                      >
                        {slide.title && (
                          <h2 className="font-serif text-base font-semibold text-white drop-shadow-lg sm:text-xl lg:text-3xl">
                            {slide.title}
                          </h2>
                        )}
                        {slide.subtitle && (
                          <p className="mt-1.5 max-w-md text-xs text-white drop-shadow-md sm:mt-2 sm:text-sm lg:text-base">
                            {slide.subtitle}
                          </p>
                        )}
                        {slide.buttonText && (
                          <span className="mt-3 inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-accent-foreground hover:bg-accent/90 sm:mt-4 sm:px-5 sm:py-2.5 sm:text-sm">
                            {slide.buttonText}
                            <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" />
                          </span>
                        )}
                      </div>
                    )}
                  </Link>
                );
              })}

              {total > 1 && (
                <>
                  <button
                    onClick={goPrev}
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1.5 text-foreground shadow-md transition-all hover:bg-white sm:left-3 sm:p-2"
                    aria-label="Previous slide"
                  >
                    <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                  <button
                    onClick={goNext}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1.5 text-foreground shadow-md transition-all hover:bg-white sm:right-3 sm:p-2"
                    aria-label="Next slide"
                  >
                    <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </>
              )}

              {total > 1 && (
                <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 sm:bottom-3">
                  {slides.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrent(idx)}
                      className={cn(
                        "h-1.5 rounded-full transition-all sm:h-2",
                        idx === current
                          ? "w-5 bg-accent sm:w-6"
                          : "w-1.5 bg-white/60 hover:bg-white sm:w-2"
                      )}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
