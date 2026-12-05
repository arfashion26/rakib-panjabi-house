import { getHomepageContent } from "@/lib/services/homepage";
import { getProducts, getHomepageOrderedCategories } from "@/lib/services/products";
import { MegaHero } from "@/components/home/mega-hero";
import { TrustBadges } from "@/components/home/trust-badges";
import { FeaturedCategories } from "@/components/home/featured-categories";
import {
  CategoryProductExplorer,
  type ExplorerCategory,
} from "@/components/home/category-product-explorer";
import { FlashSale } from "@/components/home/flash-sale";
import { BudgetDealsStrip } from "@/components/home/budget-deals-strip";
import { NewArrivals } from "@/components/home/new-arrivals";
import {
  CategorySpotlights,
  type CategorySpotlightGroup,
} from "@/components/home/category-spotlights";
import { TrendingProducts } from "@/components/home/product-sections";
import { WhatsAppOrderCta } from "@/components/home/whatsapp-order-cta";

// Render homepage dynamically from local Hostinger MySQL so build-time
// empty renders are never cached and catalog updates appear immediately.
export const dynamic = "force-dynamic";

export default async function Home() {
  // Parallel fetches — fast batched queries against local Hostinger MySQL
  const [content, trendingRes, catalogRes, categories] = await Promise.all([
    getHomepageContent(),
    getProducts({ isBestSeller: true, sortBy: "popular", limit: 8 }),
    getProducts({ sortBy: "newest", limit: 250 }),
    getHomepageOrderedCategories(),
  ]);

  const trending = trendingRes.products;
  const catalogProducts = catalogRes.products;
  const totalActiveCount = catalogRes.total || catalogProducts.length;

  // Categories excluded from homepage spotlight/tab sections by store preference
  const EXCLUDED_SPOTLIGHT_KEYWORDS = ["food storage tote bag"];
  const isExcludedCategory = (name: string, slug: string) => {
    const combined = `${name} ${slug}`.toLowerCase();
    return EXCLUDED_SPOTLIGHT_KEYWORDS.some((kw) => combined.includes(kw));
  };

  // Build category product counts from the fetched catalog to power the
  // interactive Category Explorer tabs and Curated Category Spotlights.
  const countByCatId = new Map<string, number>();
  const productsByCatId = new Map<string, any[]>();
  for (const p of catalogProducts) {
    if (!p.category_id) continue;
    countByCatId.set(p.category_id, (countByCatId.get(p.category_id) || 0) + 1);
    const list = productsByCatId.get(p.category_id) || [];
    list.push(p);
    productsByCatId.set(p.category_id, list);
  }

  const rankedCategories: ExplorerCategory[] = categories
    .filter((c) => !isExcludedCategory(c.name, c.slug))
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      count: countByCatId.get(c.id) || 0,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  const explorerCategories = rankedCategories.slice(0, 8);

  // Pick top 3 distinct categories with >= 4 products for dedicated collection spotlights
  const spotlightGroups: CategorySpotlightGroup[] = rankedCategories
    .filter((c) => (productsByCatId.get(c.id)?.length || 0) >= 4)
    .slice(0, 3)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      totalCount: c.count,
      products: (productsByCatId.get(c.id) || []).slice(0, 4),
    }));

  return (
    <>
      <MegaHero
        slides={content.heroSlides || []}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          image: c.image,
          parent_id: c.parent_id,
        }))}
        announcement={content.announcement}
      />
      <TrustBadges />
      <FeaturedCategories />
      <CategoryProductExplorer
        categories={explorerCategories}
        products={catalogProducts}
        totalActiveCount={totalActiveCount}
      />
      <FlashSale />
      <BudgetDealsStrip />
      <NewArrivals />
      <CategorySpotlights groups={spotlightGroups} />
      <TrendingProducts products={trending} />
      <WhatsAppOrderCta />
    </>
  );
}
