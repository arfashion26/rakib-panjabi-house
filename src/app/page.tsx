import { getHomepageContent } from "@/lib/services/homepage";
import { getProducts, getCategories } from "@/lib/services/products";
import { MegaHero } from "@/components/home/mega-hero";
import { TrustBadges } from "@/components/home/trust-badges";
import { FeaturedCategories } from "@/components/home/featured-categories";
import { NewArrivals } from "@/components/home/new-arrivals";
import { TrendingProducts } from "@/components/home/product-sections";
import { FlashSale } from "@/components/home/flash-sale";
import { PremiumCTAContent } from "@/components/home/premium-collection-cta-content";
import { BrandStoryContent } from "@/components/home/brand-story-content";
import { CustomerReviewsContent } from "@/components/home/customer-reviews-content";
import { InstagramFeed } from "@/components/home/instagram-feed";
import { BlogPosts } from "@/components/home/blog-posts";

// Render homepage dynamically from local Hostinger MySQL so build-time
// empty renders are never cached and catalog updates appear immediately.
export const dynamic = "force-dynamic";

export default async function Home() {
  // Parallel fetches — all run concurrently for faster TTFB
  const [content, trendingRes, categories] = await Promise.all([
    getHomepageContent(),
    getProducts({ isBestSeller: true, sortBy: "popular", limit: 4 }),
    getCategories(),
  ]);
  const trending = trendingRes.products;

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
      <NewArrivals />
      <FlashSale />
      <TrendingProducts products={trending} />
      <PremiumCTAContent content={content.premiumCta} />
      <BrandStoryContent content={content.brandStory} />
      <CustomerReviewsContent content={content.reviewsSection} />
      <InstagramFeed content={content.instagram} />
      <BlogPosts />
    </>
  );
}
