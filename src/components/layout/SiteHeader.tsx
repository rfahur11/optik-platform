"use client";

import Link from "next/link";
import { Glasses, ShoppingBag, User, ShieldCheck, Search, Globe } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";

export function SiteHeader() {
  const { locale, dict, toggleLocale } = useI18n();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DDD0] bg-[#FAF8F5]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-[#133C2D]">
          <Glasses className="h-5 w-5 text-[#14532D]" />
          <span>{dict.brandName}</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#5C635E] md:flex">
          <Link href="/frames" className="transition-colors hover:text-[#133C2D]">
            {dict.nav.frames}
          </Link>
          <Link href="/contact-lenses" className="transition-colors hover:text-[#133C2D]">
            {dict.nav.contactLenses}
          </Link>
          <Link href="/orders/track" className="transition-colors hover:text-[#133C2D]">
            {dict.nav.trackOrder}
          </Link>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-[#133C2D] transition-colors hover:text-[#14532D]"
          >
            <ShieldCheck className="h-4 w-4" />
            {dict.nav.staffPortal}
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={locale === "id" ? "Switch language to English" : "Ganti bahasa ke Indonesia"}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E5DDD0] bg-[#F5EFE6] px-2.5 py-1.5 text-xs font-semibold text-[#133C2D] transition-colors hover:bg-[#EAE1D3]"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{locale === "id" ? "ID" : "EN"}</span>
          </button>
          <Link
            href="/orders/track"
            className="rounded-lg p-2 text-[#5C635E] hover:bg-[#F5EFE6] md:hidden"
            aria-label={dict.nav.trackOrder}
          >
            <Search className="h-5 w-5" />
          </Link>
          <Link
            href="/cart"
            className="rounded-lg p-2 text-[#1C2420] hover:bg-[#F5EFE6]"
            aria-label={dict.nav.cart}
          >
            <ShoppingBag className="h-5 w-5" />
          </Link>
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CDC0] bg-white px-3 py-1.5 text-xs font-medium text-[#1C2420] transition-colors hover:bg-[#F5EFE6]"
          >
            <User className="h-4 w-4 text-[#14532D]" />
            <span className="hidden sm:inline">{dict.nav.account}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
