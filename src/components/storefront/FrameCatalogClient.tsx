"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, RefreshCw, Glasses } from "lucide-react";
import { formatCurrency, t, type Locale } from "@/lib/i18n";
import { useI18n } from "@/components/providers/I18nProvider";

interface FrameItem {
  id: string;
  slug: string;
  name: string;
  brand: string;
  basePriceMinor: number;
  material: string;
  shape: string;
  rimType: "full_rim" | "semi_rimless" | "rimless";
  lensWidthMm: number;
  bridgeWidthMm: number;
  templeLengthMm: number;
  totalAvailable: number;
  variants: Array<{ id: string; colorName: string; colorHex: string }>;
}

export function FrameCatalogClient({
  initialLocale,
}: {
  initialLocale?: Locale;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale: ctxLocale } = useI18n();
  const locale = initialLocale ?? ctxLocale;
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<FrameItem[]>([]);
  const [currency, setCurrency] = useState("IDR");

  const queryStr = searchParams.toString();

  const fetchFrames = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch(`/api/v1/catalog/frames?${queryStr}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setItems(data.items ?? []);
      setCurrency(data.currency ?? "IDR");
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [queryStr]);

  useEffect(() => {
    fetchFrames();
  }, [fetchFrames]);

  function updateFilter(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`/frames?${next.toString()}`);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DDD0] pb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#133C2D]">{t(locale, "catalogTitle")}</h1>
          <p className="mt-1 text-sm text-[#5C635E]">{t(locale, "catalogSubtitle")}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <SlidersHorizontal className="h-4 w-4 text-[#5C635E]" />
        <select
          aria-label={t(locale, "filterShape")}
          value={searchParams.get("shape") ?? ""}
          onChange={(e) => updateFilter("shape", e.target.value)}
          className="rounded-lg border border-[#D6CDC0] bg-white px-3 py-2 text-sm text-[#1C2420]"
        >
          <option value="">{t(locale, "filterShape")}</option>
          <option value="round">Round</option>
          <option value="square">Square</option>
          <option value="aviator">Aviator</option>
        </select>
        <select
          aria-label={t(locale, "filterMaterial")}
          value={searchParams.get("material") ?? ""}
          onChange={(e) => updateFilter("material", e.target.value)}
          className="rounded-lg border border-[#D6CDC0] bg-white px-3 py-2 text-sm text-[#1C2420]"
        >
          <option value="">{t(locale, "filterMaterial")}</option>
          <option value="acetate">Acetate</option>
          <option value="titanium">Titanium</option>
        </select>
        <select
          aria-label={t(locale, "filterRim")}
          value={searchParams.get("rimType") ?? ""}
          onChange={(e) => updateFilter("rimType", e.target.value)}
          className="rounded-lg border border-[#D6CDC0] bg-white px-3 py-2 text-sm text-[#1C2420]"
        >
          <option value="">{t(locale, "filterRim")}</option>
          <option value="full_rim">{t(locale, "rim_full_rim")}</option>
          <option value="semi_rimless">{t(locale, "rim_semi_rimless")}</option>
          <option value="rimless">{t(locale, "rim_rimless")}</option>
        </select>
        {queryStr && (
          <button
            type="button"
            onClick={() => router.push("/frames")}
            className="text-sm font-medium text-[#14532D] hover:underline"
          >
            {t(locale, "filterReset")}
          </button>
        )}
      </div>

      {status === "loading" && (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-xl border border-[#E5DDD0] bg-[#F5EFE6]" />
          ))}
        </div>
      )}

      {status === "error" && (
        <div className="mt-10 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-900">{t(locale, "errorTitle")}</p>
          <button
            type="button"
            onClick={fetchFrames}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
          >
            <RefreshCw className="h-4 w-4" />
            {t(locale, "errorRetry")}
          </button>
        </div>
      )}

      {status === "ready" && items.length === 0 && (
        <div className="mt-10 rounded-xl border border-[#E5DDD0] bg-[#F5EFE6] p-10 text-center">
          <Glasses className="mx-auto h-8 w-8 text-[#5C635E]" />
          <p className="mt-3 font-medium text-[#133C2D]">{t(locale, "emptyTitle")}</p>
          <p className="mt-1 text-sm text-[#5C635E]">{t(locale, "emptyDesc")}</p>
          <button
            type="button"
            onClick={() => router.push("/frames")}
            className="mt-4 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-[#FAF8F5] hover:bg-[#133C2D]"
          >
            {t(locale, "filterReset")}
          </button>
        </div>
      )}

      {status === "ready" && items.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-[#E5DDD0] bg-white p-4 shadow-xs transition-shadow hover:shadow-sm"
            >
              <div>
                <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-[#F5EFE6] text-[#5C635E]">
                  <Glasses className="h-12 w-12 text-[#14532D]/60" />
                </div>
                <div className="mt-4 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#5C635E]">{item.brand}</p>
                    <h2 className="font-semibold text-[#133C2D]">{item.name}</h2>
                  </div>
                  <span className="rounded-full bg-[#F5EFE6] px-2.5 py-0.5 text-xs font-medium text-[#133C2D]">
                    {t(locale, `rim_${item.rimType}`)}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-[#5C635E]">
                  <span className="tabular-nums">
                    {item.lensWidthMm} - {item.bridgeWidthMm} - {item.templeLengthMm} mm
                  </span>
                  <span className="font-medium text-[#14532D]">
                    {item.totalAvailable > 0 ? t(locale, "inStock") : t(locale, "outOfStock")}
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#E5DDD0]/60 pt-3">
                <span className="tabular-nums text-sm font-semibold text-[#1C2420]">
                  {formatCurrency(item.basePriceMinor, currency)}
                </span>
                <Link
                  href={`/frames/${item.slug}`}
                  className="rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-medium text-[#FAF8F5] transition-colors hover:bg-[#133C2D]"
                >
                  {t(locale, "viewDetail")}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
