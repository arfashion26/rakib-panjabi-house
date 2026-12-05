import { getHomepageOrderedCategories } from "@/lib/services/products";
import { createAdminClient } from "@/lib/supabase";
import { FeaturedCategoriesClient } from "./featured-categories-client";

export async function FeaturedCategories() {
  let showcase: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    image: string | null;
    productCount: number;
  }> = [];

  try {
    const admin = createAdminClient();
    const [sorted, productsRes, imagesRes] = await Promise.all([
      getHomepageOrderedCategories(),
      admin.from("products").select("id, category_id").eq("status", "ACTIVE"),
      admin
        .from("product_images")
        .select("product_id, url, position")
        .order("position", { ascending: true }),
    ]);

    const countByCat = new Map<string, number>();
    const firstProdByCat = new Map<string, string>();
    for (const p of productsRes.data || []) {
      if (!p.category_id) continue;
      countByCat.set(p.category_id, (countByCat.get(p.category_id) || 0) + 1);
      if (!firstProdByCat.has(p.category_id)) {
        firstProdByCat.set(p.category_id, p.id);
      }
    }

    const firstImgByProd = new Map<string, string>();
    for (const img of imagesRes.data || []) {
      if (!firstImgByProd.has(img.product_id) && img.url) {
        firstImgByProd.set(img.product_id, img.url);
      }
    }

    // Prioritize featured categories + categories with the most active products
    // Exclude store-hidden homepage categories (e.g. food storage tote bag)
    const EXCLUDED_KEYWORDS = ["food storage tote bag"];
    const enriched = sorted
      .filter((c) => {
        const combined = `${c.name} ${c.slug}`.toLowerCase();
        return !EXCLUDED_KEYWORDS.some((kw) => combined.includes(kw));
      })
      .map((c) => {
        const productCount = countByCat.get(c.id) || 0;
        const fallbackProdId = firstProdByCat.get(c.id);
        const fallbackImg = fallbackProdId ? firstImgByProd.get(fallbackProdId) || null : null;
        return {
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description,
          image: c.image || fallbackImg,
          isFeatured: Boolean(c.is_featured),
          productCount,
        };
      })
      .filter((c) => c.productCount > 0 || c.isFeatured);

    // Show featured first, then fill up to 8 with highest product-count categories
    const featuredOnes = enriched.filter((c) => c.isFeatured);
    const others = enriched
      .filter((c) => !c.isFeatured)
      .sort((a, b) => b.productCount - a.productCount);

    showcase = [...featuredOnes, ...others].slice(0, 8).map(({ isFeatured: _, ...rest }) => rest);
  } catch {
    // Fallback to empty
  }

  if (showcase.length === 0) return null;

  return <FeaturedCategoriesClient featured={showcase} />;
}
