import { NextRequest, NextResponse } from "next/server";
import { createServerClientHelper, createAdminClient } from "@/lib/supabase";

/**
 * Verify that the current user is an admin (SUPER_ADMIN, ADMIN, MANAGER, or STAFF).
 * Returns the user's profile or null if not authorized.
 */
async function verifyAdmin() {
  const supabase = await createServerClientHelper();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, role, status")
    .eq("id", user.id)
    .single();

  if (!profile || profile.status !== "ACTIVE") return null;
  if (!["SUPER_ADMIN", "ADMIN", "MANAGER", "STAFF"].includes(profile.role)) {
    return null;
  }
  return profile;
}

/**
 * GET /api/admin/products
 * Fetch all products (including drafts, archived) with their variants
 */
export async function GET() {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();

    // Fetch products
    const { data: products, error } = await admin
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Batch-fetch all sizes, colors, images, specifications, and order counts
    // in 5 parallel queries (instead of N*5 per-product queries).
    const productList = products || [];
    const [sizesRes, colorsRes, imagesRes, specsRes, orderItemsRes] =
      await Promise.all([
        admin
          .from("product_sizes")
          .select("*")
          .order("sort_order", { ascending: true }),
        admin.from("product_colors").select("*"),
        admin
          .from("product_images")
          .select("*")
          .order("position", { ascending: true }),
        admin.from("product_specifications").select("product_id, name, value"),
        admin.from("order_items").select("product_id, order_id"),
      ]);

    const sizesByProd = new Map<string, any[]>();
    for (const row of sizesRes.data || []) {
      const list = sizesByProd.get(row.product_id) || [];
      list.push(row);
      sizesByProd.set(row.product_id, list);
    }

    const colorsByProd = new Map<string, any[]>();
    for (const row of colorsRes.data || []) {
      const list = colorsByProd.get(row.product_id) || [];
      list.push(row);
      colorsByProd.set(row.product_id, list);
    }

    const imagesByProd = new Map<string, any[]>();
    for (const row of imagesRes.data || []) {
      const list = imagesByProd.get(row.product_id) || [];
      list.push(row);
      imagesByProd.set(row.product_id, list);
    }

    const specsByProd = new Map<string, Array<{ key: string; value: string }>>();
    for (const row of specsRes.data || []) {
      const list = specsByProd.get(row.product_id) || [];
      list.push({ key: row.name, value: row.value });
      specsByProd.set(row.product_id, list);
    }

    const orderCountByProd = new Map<string, number>();
    for (const row of orderItemsRes.data || []) {
      if (!row.product_id) continue;
      orderCountByProd.set(
        row.product_id,
        (orderCountByProd.get(row.product_id) || 0) + 1
      );
    }

    const productsWithVariants = productList.map((product) => ({
      ...product,
      sizes: sizesByProd.get(product.id) || [],
      colors: colorsByProd.get(product.id) || [],
      images: imagesByProd.get(product.id) || [],
      specifications: specsByProd.get(product.id) || [],
      order_count: orderCountByProd.get(product.id) || 0,
    }));

    return NextResponse.json({
      success: true,
      products: productsWithVariants,
    });
  } catch (error: any) {
    console.error("Get products error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Server error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/products
 * Create a new product with sizes, colors (each with stock), and images
 */
export async function POST(request: NextRequest) {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    // Only ADMIN and SUPER_ADMIN can create products
    if (!["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(adminProfile.role)) {
      return NextResponse.json(
        { success: false, error: "Only admins and managers can create products" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      name,
      slug,
      sku,
      description,
      shortDescription,
      fabric,
      fit,
      care,
      origin,
      brandId,
      categoryId,
      price,
      discountPrice,
      costPrice,
      status,
      isFeatured,
      isBestSeller,
      isNewArrival,
      isFlashSale,
      weight,
      weightUnit,
      stock,
      metaTitle,
      metaDescription,
      searchKeywords,
      sizes, // Array of { size, stock, sortOrder }
      colors, // Array of { name, hexValue, stock }
      images, // Array of { url, altText, isPrimary }
      specifications, // Array of { key, value }
    } = body;

    // Validate required fields
    if (!name || !sku || !description || !categoryId || !price) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: name, sku, description, categoryId, price" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Generate slug from name if not provided
    const finalSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

    // Create the product
    const { data: product, error: productError } = await admin
      .from("products")
      .insert({
        name,
        slug: finalSlug,
        sku,
        description,
        short_description: shortDescription || null,
        fabric: fabric || null,
        fit: fit || null,
        care: care || null,
        origin: origin || null,
        brand_id: brandId || null,
        category_id: categoryId,
        price: parseFloat(price),
        discount_price: discountPrice ? parseFloat(discountPrice) : null,
        cost_price: costPrice ? parseFloat(costPrice) : null,
        currency: "BDT",
        status: status || "DRAFT",
        type: "PHYSICAL",
        is_featured: isFeatured || false,
        is_best_seller: isBestSeller || false,
        is_new_arrival: isNewArrival || false,
        is_flash_sale: isFlashSale || false,
        allow_preorder: false,
        allow_reviews: true,
        allow_returns: true,
        meta_title: metaTitle || null,
        meta_description: metaDescription || null,
        search_keywords: searchKeywords || null,
        weight: weight != null && weight !== "" ? parseFloat(weight) : null,
        weight_unit: weightUnit || "kg",
        stock: stock != null ? parseInt(stock) : 0,
        published_at: status === "ACTIVE" ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (productError) {
      return NextResponse.json(
        { success: false, error: productError.message },
        { status: 400 }
      );
    }

    // Insert sizes (if provided)
    if (sizes && sizes.length > 0) {
      const sizesToInsert = sizes.map((s: any, idx: number) => ({
        product_id: product.id,
        size: s.size,
        stock: parseInt(s.stock) || 0,
        sort_order: s.sortOrder ?? idx,
      }));
      await admin.from("product_sizes").insert(sizesToInsert);
    }

    // Insert colors (if provided)
    if (colors && colors.length > 0) {
      const colorsToInsert = colors.map((c: any) => ({
        product_id: product.id,
        name: c.name,
        hex_value: c.hexValue,
        stock: parseInt(c.stock) || 0,
      }));
      await admin.from("product_colors").insert(colorsToInsert);
    }

    // Insert images (if provided)
    if (images && images.length > 0) {
      const imagesToInsert = images.map((img: any, idx: number) => ({
        product_id: product.id,
        url: img.url,
        alt_text: img.altText || name,
        is_primary: img.isPrimary || idx === 0,
        position: idx,
      }));
      await admin.from("product_images").insert(imagesToInsert);
    }

    // Insert specifications (if provided)
    if (specifications && specifications.length > 0) {
      const specsToInsert = specifications
        .filter((s: any) => s.key && s.value)
        .map((s: any) => ({
          product_id: product.id,
          name: s.key,
          value: s.value,
        }));
      if (specsToInsert.length > 0) {
        await admin.from("product_specifications").insert(specsToInsert);
      }
    }

    return NextResponse.json({
      success: true,
      product: { id: product.id, slug: product.slug, sku: product.sku },
    });
  } catch (error: any) {
    console.error("Create product error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Server error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/products?id=xxx
 * Delete a product (cascade deletes sizes, colors, images)
 */
export async function DELETE(request: NextRequest) {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(adminProfile.role)) {
      return NextResponse.json(
        { success: false, error: "Only admins and managers can delete products" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("id");

    if (!productId) {
      return NextResponse.json(
        { success: false, error: "Product ID required" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Delete related records (some have CASCADE, some need manual delete)
    await admin.from("product_images").delete().eq("product_id", productId);
    await admin.from("product_sizes").delete().eq("product_id", productId);
    await admin.from("product_colors").delete().eq("product_id", productId);
    await admin.from("product_specifications").delete().eq("product_id", productId);
    await admin.from("product_tags").delete().eq("product_id", productId);
    await admin.from("cart_items").delete().eq("product_id", productId);
    await admin.from("wishlist_items").delete().eq("product_id", productId);
    await admin.from("compare_items").delete().eq("product_id", productId);
    await admin.from("recently_viewed").delete().eq("product_id", productId);

    // Set order_items.product_id to NULL (preserve order history)
    // Wrapped in try-catch: column might be NOT NULL, that's OK — 
    // the SQL fix (ON DELETE SET NULL) handles this at DB level
    try {
      await admin.from("order_items").update({ product_id: null }).eq("product_id", productId);
    } catch {
      // Ignore — will be handled by foreign key ON DELETE SET NULL
    }

    // Now delete the product
    const { error } = await admin.from("products").delete().eq("id", productId);

    if (error) {
      console.error("Delete product DB error:", error.message);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Delete product error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Server error" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/products?id=xxx
 * Update an existing product
 */
export async function PUT(request: NextRequest) {
  try {
    const adminProfile = await verifyAdmin();
    if (!adminProfile) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(adminProfile.role)) {
      return NextResponse.json(
        { success: false, error: "Only admins and managers can update products" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("id");

    if (!productId) {
      return NextResponse.json(
        { success: false, error: "Product ID required" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const admin = createAdminClient();

    // Update product fields
    const updateData: any = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.slug !== undefined) updateData.slug = body.slug;
    if (body.sku !== undefined) updateData.sku = body.sku;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.shortDescription !== undefined) updateData.short_description = body.shortDescription;
    if (body.fabric !== undefined) updateData.fabric = body.fabric;
    if (body.fit !== undefined) updateData.fit = body.fit;
    if (body.care !== undefined) updateData.care = body.care;
    if (body.origin !== undefined) updateData.origin = body.origin;
    if (body.brandId !== undefined) updateData.brand_id = body.brandId;
    if (body.categoryId !== undefined) updateData.category_id = body.categoryId;
    if (body.price !== undefined) updateData.price = parseFloat(body.price);
    if (body.discountPrice !== undefined) updateData.discount_price = body.discountPrice ? parseFloat(body.discountPrice) : null;
    if (body.costPrice !== undefined) updateData.cost_price = body.costPrice ? parseFloat(body.costPrice) : null;
    if (body.status !== undefined) {
      updateData.status = body.status;
      if (body.status === "ACTIVE" && !body.publishedAt) {
        updateData.published_at = new Date().toISOString();
      }
    }
    if (body.isFeatured !== undefined) updateData.is_featured = body.isFeatured;
    if (body.isBestSeller !== undefined) updateData.is_best_seller = body.isBestSeller;
    if (body.isNewArrival !== undefined) updateData.is_new_arrival = body.isNewArrival;
    if (body.isFlashSale !== undefined) updateData.is_flash_sale = body.isFlashSale;
    if (body.metaTitle !== undefined) updateData.meta_title = body.metaTitle;
    if (body.metaDescription !== undefined) updateData.meta_description = body.metaDescription;
    if (body.searchKeywords !== undefined) updateData.search_keywords = body.searchKeywords;
    if (body.weight !== undefined) {
      updateData.weight = body.weight != null && body.weight !== "" ? parseFloat(body.weight) : null;
    }
    if (body.weightUnit !== undefined) updateData.weight_unit = body.weightUnit || "kg";
    if (body.stock !== undefined) updateData.stock = parseInt(body.stock) || 0;

    const { error: updateError } = await admin
      .from("products")
      .update(updateData)
      .eq("id", productId);

    if (updateError) {
      return NextResponse.json({ success: false, error: updateError.message }, { status: 400 });
    }

    // Update sizes (replace all)
    if (body.sizes !== undefined) {
      await admin.from("product_sizes").delete().eq("product_id", productId);
      if (body.sizes.length > 0) {
        await admin.from("product_sizes").insert(
          body.sizes.map((s: any, idx: number) => ({
            product_id: productId,
            size: s.size,
            stock: parseInt(s.stock) || 0,
            sort_order: s.sortOrder ?? idx,
          }))
        );
      }
    }

    // Update colors (replace all)
    if (body.colors !== undefined) {
      await admin.from("product_colors").delete().eq("product_id", productId);
      if (body.colors.length > 0) {
        await admin.from("product_colors").insert(
          body.colors.map((c: any) => ({
            product_id: productId,
            name: c.name,
            hex_value: c.hexValue,
            stock: parseInt(c.stock) || 0,
          }))
        );
      }
    }

    // Update images (replace all) — THIS WAS MISSING!
    if (body.images !== undefined) {
      await admin.from("product_images").delete().eq("product_id", productId);
      if (body.images.length > 0) {
        const imagesToInsert = body.images
          .filter((img: any) => img.url) // Only insert images with a URL
          .map((img: any, idx: number) => ({
            product_id: productId,
            url: img.url,
            alt_text: img.altText || body.name || "Product image",
            is_primary: img.isPrimary || idx === 0,
            position: idx,
          }));
        if (imagesToInsert.length > 0) {
          await admin.from("product_images").insert(imagesToInsert);
        }
      }
    }

    // Update specifications (replace all)
    if (body.specifications !== undefined) {
      await admin.from("product_specifications").delete().eq("product_id", productId);
      if (body.specifications.length > 0) {
        const specsToInsert = body.specifications
          .filter((s: any) => s.key && s.value)
          .map((s: any) => ({
            product_id: productId,
            name: s.key,
            value: s.value,
          }));
        if (specsToInsert.length > 0) {
          await admin.from("product_specifications").insert(specsToInsert);
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Update product error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Server error" },
      { status: 500 }
    );
  }
}
