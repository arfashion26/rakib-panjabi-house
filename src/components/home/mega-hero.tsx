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

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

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

  // Refs for measuring each category trigger + the positioning wrapper + the
  // scrollable category bar + the rendered dropdown panel, so the dropdown
  // opens directly beneath the hovered category in the exact same coordinate
  // system as its `absolute` positioning container.
  const wrapperRef = React.useRef<HTMLDivElement | null>(null);
  const barRef = React.useRef<HTMLDivElement | null>(null);
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const itemRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  // Left offset (px) of the dropdown relative to `wrapperRef`.
  const [panelLeft, setPanelLeft] = React.useState(0);
  // Max width (px) so the dropdown never exceeds the visible bar width.
  const [panelMaxWidth, setPanelMaxWidth] = React.useState(340);

  // Per-category "View More" expansion. When a category has more than
  // SUB_LIMIT sub-categories, only the first SUB_LIMIT are shown until the
  // user clicks "View More".
  const [expandedCats, setExpandedCats] = React.useState<Set<string>>(new Set());
  // Max sub-categories shown before a "View More" button appears.
  const SUB_LIMIT = 10;

  const cancelClose = React.useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeImmediately = React.useCallback(() => {
    cancelClose();
    setHoveredCategory(null);
  }, [cancelClose]);

  const updatePanelPosition = React.useCallback(
    (id: string, useMeasuredWidth: boolean) => {
      const trigger = itemRefs.current[id];
      const wrapper = wrapperRef.current;
      const bar = barRef.current;
      if (!trigger || !wrapper || !bar) return;

      const t = trigger.getBoundingClientRect();
      const w = wrapper.getBoundingClientRect();
      const b = bar.getBoundingClientRect();

      // Visible bar bounds and trigger edge in `wrapper`'s coordinate system
      // (the direct `relative` containing block of the `absolute` dropdown).
      const minLeft = b.left - w.left;
      const maxRight = b.right - w.left;
      const triggerLeft = t.left - w.left;

      const maxWidth = Math.min(340, Math.max(0, b.width));
      setPanelMaxWidth(maxWidth);

      const measuredWidth = useMeasuredWidth
        ? panelRef.current?.offsetWidth
        : undefined;
      const panelWidth =
        measuredWidth && measuredWidth > 0 ? measuredWidth : maxWidth;

      // Align the dropdown's left edge directly with the hovered category's
      // left edge, shifting left only by the minimum amount needed when near
      // the right edge so it stays inside the bar bounds.
      const maxAllowedLeft = Math.max(minLeft, maxRight - panelWidth);
      const clampedLeft = Math.min(
        Math.max(minLeft, triggerLeft),
        maxAllowedLeft
      );
      setPanelLeft(clampedLeft);
    },
    []
  );

  const openCategory = React.useCallback(
    (id: string) => {
      cancelClose();
      setHoveredCategory(id);
      // Pre-clamp using maxWidth so the panel renders unsqueezed before
      // layout measurement refines it to the exact rendered width.
      updatePanelPosition(id, false);
    },
    [cancelClose, updatePanelPosition]
  );

  const scheduleClose = React.useCallback(() => {
    // Cancel any pending timer first
    cancelClose();
    // Delay the close so brief excursions (gap between trigger and panel,
    // accidental mouse-out for a few ms) don't dismiss the dropdown.
    closeTimerRef.current = setTimeout(() => {
      setHoveredCategory(null);
      closeTimerRef.current = null;
    }, 150);
  }, [cancelClose]);

  // Reset "View More" expansion whenever the hovered category changes, so
  // each fresh open starts at the first SUB_LIMIT items.
  React.useEffect(() => {
    setExpandedCats(new Set());
  }, [hoveredCategory]);

  // Synchronously refine the dropdown position using its exact rendered width
  // before paint, and keep it aligned on window resize or horizontal bar scroll.
  useIsomorphicLayoutEffect(() => {
    if (!hoveredCategory) return;
    updatePanelPosition(hoveredCategory, true);

    const handleReposition = () => updatePanelPosition(hoveredCategory, true);
    const bar = barRef.current;
    window.addEventListener("resize", handleReposition);
    bar?.addEventListener("scroll", handleReposition, { passive: true });
    return () => {
      window.removeEventListener("resize", handleReposition);
      bar?.removeEventListener("scroll", handleReposition);
    };
  }, [hoveredCategory, expandedCats, updatePanelPosition]);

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
        <div
          ref={wrapperRef}
          className="relative mx-auto max-w-7xl px-3 sm:px-6 lg:px-8"
        >
          <div
            ref={barRef}
            className="flex items-center gap-0.5 overflow-x-auto py-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-1"
          >
            <Link
              href="/shop"
              onMouseEnter={closeImmediately}
              onFocus={closeImmediately}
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
                  onFocus={() => openCategory(cat.id)}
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

          {/* Dropdown — rendered inside `wrapperRef` (the exact `relative`
              container we measure against) so `left: panelLeft` aligns
              pixel-for-pixel under the hovered category across all viewport
              widths. Uses absolute positioning (z-50 inside the z-30 bar) so
              it floats above the slider without being clipped by `barRef`'s
              horizontal scroll container.

              A transparent "bridge" div fills the vertical gap between the
              trigger row and the visible panel, so the mouse can travel
              between them without leaving the hover zone. */}
          {activeSubs.length > 0 && activeCat && (
            <div
              ref={panelRef}
              className="pointer-events-auto absolute top-full z-50"
              style={{
                left: panelLeft,
                maxWidth: panelMaxWidth,
              }}
              onMouseEnter={cancelClose}
              onMouseLeave={scheduleClose}
            >
              {/* Invisible bridge — covers the gap between the bottom of the
                  category bar and the top of the visible panel, so the mouse
                  never leaves the hover zone while travelling down. */}
              <div className="h-2 w-full" aria-hidden="true" />
              <div className="w-fit min-w-[240px] max-w-full rounded-xl border border-gray-200 bg-white/95 py-2 shadow-2xl backdrop-blur-xl">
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
                      onClick={closeImmediately}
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
      <div className="relative z-0 mx-auto max-w-7xl px-0 py-0 sm:px-6 sm:py-4 lg:px-8">
        <div className="relative overflow-hidden border border-border/60 bg-muted shadow-md sm:rounded-2xl">
          {total === 0 ? (
            <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-primary via-primary to-primary/80 text-center text-primary-foreground/70 sm:aspect-[21/9]">
              <div>
                <p className="text-sm font-medium">No hero slides yet</p>
                <p className="mt-1 text-xs">Add slides from Admin → Homepage</p>
              </div>
            </div>
          ) : (
            <div className="relative aspect-[16/9] sm:aspect-[21/9]">
              {slides.map((slide, idx) => {
                const slideLink = slide.link || "/shop";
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
                      <>
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
                        />
                        <div
                          className={cn(
                            "absolute inset-0 flex flex-col justify-end p-5 sm:p-8 lg:p-12",
                            slide.align === "right" && "items-end text-right",
                            slide.align === "center" && "items-center text-center",
                            (!slide.align || slide.align === "left") && "items-start"
                          )}
                        >
                          {slide.title && (
                            <h2 className="font-serif text-lg font-bold tracking-tight text-white drop-shadow-lg sm:text-2xl lg:text-4xl">
                              {slide.title}
                            </h2>
                          )}
                          {slide.subtitle && (
                            <p className="mt-1.5 max-w-lg text-xs text-white/90 drop-shadow-md sm:mt-2 sm:text-sm lg:text-base">
                              {slide.subtitle}
                            </p>
                          )}
                          {slide.buttonText && (
                            <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-[11px] font-bold uppercase tracking-wider text-accent-foreground shadow-lg transition-transform hover:scale-105 sm:mt-4 sm:px-6 sm:py-2.5 sm:text-xs">
                              {slide.buttonText}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </Link>
                );
              })}

              {total > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-all hover:bg-accent hover:text-accent-foreground sm:left-4 sm:h-10 sm:w-10"
                    aria-label="Previous slide"
                  >
                    <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-all hover:bg-accent hover:text-accent-foreground sm:right-4 sm:h-10 sm:w-10"
                    aria-label="Next slide"
                  >
                    <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </>
              )}

              {total > 1 && (
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/35 px-2.5 py-1.5 backdrop-blur-sm sm:bottom-4">
                  {slides.map((_, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setCurrent(idx)}
                      className={cn(
                        "h-1.5 rounded-full transition-all sm:h-2",
                        idx === current
                          ? "w-6 bg-accent sm:w-7"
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
