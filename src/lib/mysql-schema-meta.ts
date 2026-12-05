// Auto-generated MySQL schema metadata for type coercion & defaults.
export interface TableSchemaMeta {
  pk: string[];
  booleans: string[];
  jsons: string[];
  dates: string[];
  columns: string[];
}

export const MYSQL_SCHEMA_META: Record<string, TableSchemaMeta> = {
  "addresses": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_default"
    ],
    "jsons": [],
    "dates": [
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "user_id",
      "type",
      "first_name",
      "last_name",
      "phone",
      "alt_phone",
      "address_line1",
      "address_line2",
      "city",
      "district",
      "thana",
      "postal_code",
      "country",
      "is_default",
      "label",
      "created_at",
      "updated_at"
    ]
  },
  "banners": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_active"
    ],
    "jsons": [],
    "dates": [
      "start_date",
      "end_date",
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "title",
      "subtitle",
      "image",
      "mobile_image",
      "link_url",
      "link_text",
      "position",
      "category_id",
      "start_date",
      "end_date",
      "order",
      "is_active",
      "created_at",
      "updated_at"
    ]
  },
  "blog_comments": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "created_at"
    ],
    "columns": [
      "id",
      "post_id",
      "user_id",
      "parent_id",
      "name",
      "email",
      "content",
      "status",
      "created_at"
    ]
  },
  "blog_posts": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_featured"
    ],
    "jsons": [
      "tags"
    ],
    "dates": [
      "published_at",
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "title",
      "slug",
      "excerpt",
      "content",
      "cover_image",
      "category",
      "tags",
      "author_id",
      "status",
      "is_featured",
      "view_count",
      "like_count",
      "meta_title",
      "meta_description",
      "published_at",
      "created_at",
      "updated_at"
    ]
  },
  "brands": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_active"
    ],
    "jsons": [],
    "dates": [
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "name",
      "slug",
      "description",
      "logo",
      "website",
      "is_active",
      "created_at",
      "updated_at"
    ]
  },
  "bundle_items": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [],
    "columns": [
      "id",
      "bundle_id",
      "product_id",
      "quantity"
    ]
  },
  "bundle_products": {
    "pk": [
      "bundle_id",
      "product_id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [],
    "columns": [
      "bundle_id",
      "product_id"
    ]
  },
  "bundles": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_active"
    ],
    "jsons": [],
    "dates": [
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "name",
      "slug",
      "description",
      "price",
      "discount_price",
      "image",
      "is_active",
      "created_at",
      "updated_at"
    ]
  },
  "cart_items": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "added_at"
    ],
    "columns": [
      "id",
      "cart_id",
      "product_id",
      "quantity",
      "selected_size",
      "selected_color",
      "selected_variant_id",
      "added_at"
    ]
  },
  "carts": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "user_id",
      "created_at",
      "updated_at"
    ]
  },
  "categories": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_featured",
      "is_active"
    ],
    "jsons": [],
    "dates": [
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "name",
      "slug",
      "description",
      "image",
      "icon",
      "parent_id",
      "order",
      "is_featured",
      "is_active",
      "seo_title",
      "seo_description",
      "created_at",
      "updated_at"
    ]
  },
  "compare_items": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "created_at"
    ],
    "columns": [
      "id",
      "user_id",
      "product_id",
      "created_at"
    ]
  },
  "coupons": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_active",
      "first_time_only"
    ],
    "jsons": [
      "category_ids",
      "product_ids"
    ],
    "dates": [
      "starts_at",
      "expires_at",
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "code",
      "description",
      "type",
      "value",
      "min_order",
      "max_discount",
      "usage_limit",
      "per_user_limit",
      "used_count",
      "starts_at",
      "expires_at",
      "is_active",
      "applies_to",
      "category_ids",
      "product_ids",
      "first_time_only",
      "created_at",
      "updated_at"
    ]
  },
  "gift_vouchers": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_redeemed"
    ],
    "jsons": [],
    "dates": [
      "expires_at",
      "redeemed_at",
      "created_at"
    ],
    "columns": [
      "id",
      "code",
      "amount",
      "balance",
      "currency",
      "recipient_email",
      "recipient_name",
      "sender_name",
      "message",
      "expires_at",
      "is_redeemed",
      "redeemed_at",
      "redeemed_by_id",
      "created_at"
    ]
  },
  "homepage_reviews": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_active"
    ],
    "jsons": [],
    "dates": [
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "customer_name",
      "customer_location",
      "product_name",
      "rating",
      "review_text",
      "is_active",
      "sort_order",
      "created_at",
      "updated_at"
    ]
  },
  "nav_menu_items": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_active",
      "open_in_new_tab"
    ],
    "jsons": [],
    "dates": [
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "label",
      "label_bn",
      "href",
      "icon",
      "sort_order",
      "is_active",
      "open_in_new_tab",
      "created_at",
      "updated_at"
    ]
  },
  "newsletter_subscribers": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_active"
    ],
    "jsons": [
      "metadata"
    ],
    "dates": [
      "subscribed_at",
      "unsubscribed_at"
    ],
    "columns": [
      "id",
      "email",
      "name",
      "is_active",
      "source",
      "subscribed_at",
      "unsubscribed_at",
      "metadata"
    ]
  },
  "notifications": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_read"
    ],
    "jsons": [
      "data"
    ],
    "dates": [
      "read_at",
      "created_at"
    ],
    "columns": [
      "id",
      "user_id",
      "type",
      "title",
      "message",
      "data",
      "is_read",
      "read_at",
      "created_at"
    ]
  },
  "order_coupons": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [],
    "columns": [
      "id",
      "order_id",
      "coupon_id",
      "code",
      "discount_amount",
      "user_id"
    ]
  },
  "order_items": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [
      "product_snapshot"
    ],
    "dates": [],
    "columns": [
      "id",
      "order_id",
      "product_id",
      "name",
      "sku",
      "image",
      "quantity",
      "price",
      "discount_price",
      "total",
      "selected_size",
      "selected_color",
      "selected_variant_id",
      "product_snapshot"
    ]
  },
  "order_tracking_history": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "timestamp"
    ],
    "columns": [
      "id",
      "order_id",
      "status",
      "message",
      "location",
      "timestamp"
    ]
  },
  "orders": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "paid_at",
      "placed_at",
      "confirmed_at",
      "shipped_at",
      "delivered_at",
      "cancelled_at",
      "returned_at",
      "refunded_at",
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "order_number",
      "user_id",
      "status",
      "payment_status",
      "fulfillment_status",
      "subtotal",
      "discount_total",
      "shipping_total",
      "tax_total",
      "grand_total",
      "currency",
      "customer_name",
      "customer_email",
      "customer_phone",
      "shipping_address_json",
      "billing_address_json",
      "shipping_method",
      "shipping_provider",
      "tracking_number",
      "tracking_url",
      "payment_method",
      "payment_id",
      "payment_transaction_id",
      "paid_at",
      "customer_note",
      "admin_note",
      "cancellation_reason",
      "source",
      "placed_at",
      "confirmed_at",
      "shipped_at",
      "delivered_at",
      "cancelled_at",
      "returned_at",
      "refunded_at",
      "created_at",
      "updated_at"
    ]
  },
  "page_contents": {
    "pk": [
      "slug"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "updated_at"
    ],
    "columns": [
      "slug",
      "hero_eyebrow",
      "hero_title",
      "hero_subtitle",
      "hero_description",
      "body_content",
      "meta_title",
      "meta_description",
      "updated_at"
    ]
  },
  "payment_transactions": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [
      "raw_response"
    ],
    "dates": [
      "processed_at"
    ],
    "columns": [
      "id",
      "order_id",
      "provider",
      "transaction_id",
      "amount",
      "currency",
      "status",
      "method",
      "raw_response",
      "error_message",
      "processed_at"
    ]
  },
  "product_colors": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [],
    "columns": [
      "id",
      "product_id",
      "name",
      "hex_value",
      "image",
      "stock"
    ]
  },
  "product_frequently_bought_together": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [],
    "columns": [
      "id",
      "product_id",
      "related_id",
      "frequency"
    ]
  },
  "product_images": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_primary"
    ],
    "jsons": [],
    "dates": [],
    "columns": [
      "id",
      "product_id",
      "url",
      "alt_text",
      "width",
      "height",
      "position",
      "is_primary"
    ]
  },
  "product_sizes": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [],
    "columns": [
      "id",
      "product_id",
      "size",
      "stock",
      "sort_order"
    ]
  },
  "product_specifications": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [],
    "columns": [
      "id",
      "product_id",
      "name",
      "value"
    ]
  },
  "product_tags": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [],
    "columns": [
      "id",
      "product_id",
      "tag"
    ]
  },
  "product_variants": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_active"
    ],
    "jsons": [],
    "dates": [],
    "columns": [
      "id",
      "product_id",
      "name",
      "sku",
      "barcode",
      "price",
      "stock",
      "weight_kg",
      "is_active"
    ]
  },
  "products": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_featured",
      "is_best_seller",
      "is_new_arrival",
      "is_flash_sale",
      "allow_preorder",
      "allow_reviews",
      "allow_returns"
    ],
    "jsons": [],
    "dates": [
      "published_at",
      "flash_sale_start",
      "flash_sale_end",
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "name",
      "slug",
      "sku",
      "description",
      "short_description",
      "fabric",
      "fit",
      "care",
      "origin",
      "brand_id",
      "category_id",
      "price",
      "discount_price",
      "cost_price",
      "currency",
      "status",
      "type",
      "is_featured",
      "is_best_seller",
      "is_new_arrival",
      "is_flash_sale",
      "allow_preorder",
      "allow_reviews",
      "allow_returns",
      "meta_title",
      "meta_description",
      "search_keywords",
      "video",
      "weight_kg",
      "published_at",
      "flash_sale_start",
      "flash_sale_end",
      "created_at",
      "updated_at",
      "weight",
      "weight_unit",
      "stock"
    ]
  },
  "profiles": {
    "pk": [
      "id"
    ],
    "booleans": [
      "email_marketing_opt_in",
      "sms_marketing_opt_in"
    ],
    "jsons": [],
    "dates": [
      "last_login_at",
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "email",
      "name",
      "image",
      "phone",
      "role",
      "status",
      "preferred_lang",
      "preferred_currency",
      "email_marketing_opt_in",
      "sms_marketing_opt_in",
      "last_login_at",
      "created_at",
      "updated_at"
    ]
  },
  "recently_viewed": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "viewed_at"
    ],
    "columns": [
      "id",
      "user_id",
      "product_id",
      "viewed_at"
    ]
  },
  "refunds": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "processed_at",
      "created_at"
    ],
    "columns": [
      "id",
      "order_id",
      "user_id",
      "amount",
      "reason",
      "status",
      "processed_by",
      "processed_at",
      "created_at"
    ]
  },
  "reviews": {
    "pk": [
      "id"
    ],
    "booleans": [
      "is_verified",
      "is_featured"
    ],
    "jsons": [
      "images"
    ],
    "dates": [
      "responded_at",
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "product_id",
      "user_id",
      "order_id",
      "rating",
      "title",
      "content",
      "images",
      "is_verified",
      "is_featured",
      "status",
      "helpful_count",
      "not_helpful_count",
      "response",
      "responded_at",
      "created_at",
      "updated_at",
      "reviewer_name"
    ]
  },
  "settings": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "updated_at"
    ],
    "columns": [
      "id",
      "key",
      "value",
      "type",
      "description",
      "updated_at"
    ]
  },
  "support_tickets": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "closed_at",
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "ticket_number",
      "user_id",
      "subject",
      "message",
      "status",
      "priority",
      "assigned_to",
      "closed_at",
      "created_at",
      "updated_at"
    ]
  },
  "wishlist_items": {
    "pk": [
      "id"
    ],
    "booleans": [],
    "jsons": [],
    "dates": [
      "created_at"
    ],
    "columns": [
      "id",
      "user_id",
      "product_id",
      "created_at"
    ]
  },
  "auth_users": {
    "pk": [
      "id"
    ],
    "booleans": [
      "email_confirmed"
    ],
    "jsons": [
      "user_metadata"
    ],
    "dates": [
      "created_at",
      "updated_at"
    ],
    "columns": [
      "id",
      "email",
      "password_hash",
      "email_confirmed",
      "user_metadata",
      "created_at",
      "updated_at"
    ]
  }
};
