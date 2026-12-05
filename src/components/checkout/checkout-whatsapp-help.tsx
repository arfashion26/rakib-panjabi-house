"use client";

import * as React from "react";
import { siteConfig } from "@/lib/brand";
import { useLanguage } from "@/i18n/language-context";

/**
 * CheckoutWhatsAppHelp
 *
 * A small, inline help card shown directly beneath the "Place Order"
 * button on the checkout page. It surfaces the store's WhatsApp number
 * so customers can ask questions (size, stock, delivery, payment) BEFORE
 * committing to an order — reducing abandoned carts and order-modification
 * calls after the fact.
 *
 * Clicking the button opens wa.me with a pre-filled message in the
 * customer's current language (en / bn).
 *
 * The number is derived from siteConfig.whatsapp (single source of truth).
 * It is normalized to digits-only for the wa.me link (wa.me requires the
 * international format without "+", spaces or dashes).
 */
function normalizeWhatsAppNumber(raw: string): string {
  // Strip everything except digits. siteConfig stores "+880 1716-243949"
  // -> "8801716243949", which is the format wa.me expects.
  return raw.replace(/[^0-9]/g, "");
}

export function CheckoutWhatsAppHelp() {
  const { t, locale } = useLanguage();

  const number = normalizeWhatsAppNumber(siteConfig.whatsapp);
  // Pretty-printed number for display (keep the siteConfig formatting).
  const displayNumber = siteConfig.whatsapp;

  const message = t("checkout.whatsappPrefillMessage");
  const waUrl = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

  function openWhatsApp() {
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div
      className="mt-3 flex items-center gap-3 rounded-lg border border-[#25D366]/40 bg-[#25D366]/5 p-3"
      role="region"
      aria-label={t("checkout.whatsappHelpTitle")}
    >
      {/* WhatsApp icon badge */}
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white">
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
      </div>

      {/* Text + button */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground sm:text-sm">
            {t("checkout.whatsappHelpTitle")}
          </p>
          <p className="text-[11px] text-muted-foreground sm:text-xs">
            {t("checkout.whatsappHelpText")}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#1ebe5d] sm:text-xs" dir="ltr">
            {displayNumber}
          </p>
        </div>

        <button
          type="button"
          onClick={openWhatsApp}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#25D366] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1ebe5d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]/40 sm:text-sm"
        >
          {t("checkout.whatsappChatButton")}
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 17L17 7M17 7H8M17 7v9" />
          </svg>
        </button>
      </div>
    </div>
  );
}
