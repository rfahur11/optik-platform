"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Trash2, RefreshCw, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/i18n";
import { useI18n } from "@/components/providers/I18nProvider";

interface CartItem {
  id: string;
  variantId: string;
  qty: number;
  lensPackageId: string | null;
}

interface GuestDraftItem {
  variantId: string;
  qty: number;
  frameName?: string;
  variantColor?: string;
  estimatedMinor?: number;
}

export default function CartPage() {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<CartItem[]>([]);
  const [drafts, setDrafts] = useState<GuestDraftItem[]>([]);

  async function loadCart() {
    setStatus("loading");
    try {
      const localDraft = JSON.parse(
        localStorage.getItem("optik_guest_cart_draft") ?? "[]"
      ) as GuestDraftItem[];
      setDrafts(Array.isArray(localDraft) ? localDraft : []);

      const res = await fetch("/api/v1/cart");
      if (res.status === 401) {
        setItems([]);
        setStatus("ready");
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setItems(data.items ?? []);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }

  useEffect(() => {
    loadCart();
  }, []);

  async function removeItem(itemId: string) {
    await fetch(`/api/v1/cart?itemId=${encodeURIComponent(itemId)}`, { method: "DELETE" });
    loadCart();
  }

  function clearGuestDraft(index: number) {
    const next = drafts.filter((_, i) => i !== index);
    localStorage.setItem("optik_guest_cart_draft", JSON.stringify(next));
    setDrafts(next);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-[#133C2D]">
        {isEn ? "Shopping Cart" : "Keranjang Belanja"}
      </h1>

      {status === "loading" && (
        <div className="mt-6 h-32 animate-pulse rounded-xl bg-[#F5EFE6]" />
      )}

      {status === "error" && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-900">
            {isEn ? "Failed to load cart" : "Gagal memuat keranjang"}
          </p>
          <button
            type="button"
            onClick={loadCart}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm text-white"
          >
            <RefreshCw className="h-4 w-4" />
            {isEn ? "Retry" : "Coba Lagi"}
          </button>
        </div>
      )}

      {status === "ready" && items.length === 0 && drafts.length === 0 && (
        <div className="mt-8 rounded-xl border border-[#E5DDD0] bg-[#F5EFE6] p-10 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-[#5C635E]" />
          <p className="mt-3 font-medium text-[#133C2D]">
            {isEn ? "Your cart is currently empty" : "Keranjang Anda masih kosong"}
          </p>
          <Link
            href="/frames"
            className="mt-4 inline-block rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-[#FAF8F5] hover:bg-[#133C2D]"
          >
            {isEn ? "Browse Frames" : "Jelajahi Koleksi Frame"}
          </Link>
        </div>
      )}

      {status === "ready" && (items.length > 0 || drafts.length > 0) && (
        <div className="mt-6 space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-xl border border-[#E5DDD0] bg-white p-4"
            >
              <div>
                <p className="text-sm font-medium text-[#133C2D]">Varian: {item.variantId}</p>
                <p className="tabular-nums text-xs text-[#5C635E]">
                  {isEn ? "Qty" : "Jumlah"}: {item.qty}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="rounded-lg p-2 text-[#5C635E] hover:bg-[#F5EFE6] hover:text-red-600"
                aria-label={isEn ? "Remove item" : "Hapus item"}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

          {drafts.map((d, idx) => (
            <div
              key={`${d.variantId}-${idx}`}
              className="flex items-center justify-between rounded-xl border border-dashed border-[#D6CDC0] bg-[#F5EFE6] p-4"
            >
              <div>
                <p className="text-sm font-semibold text-[#133C2D]">
                  {d.frameName ?? d.variantId} ({d.variantColor ?? "Standard"})
                </p>
                <p className="text-xs text-[#5C635E]">
                  {isEn ? "Draft item — sign in on Checkout" : "Draf lokal — masuk akun saat Checkout"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {d.estimatedMinor && (
                  <span className="tabular-nums text-sm font-semibold text-[#14532D]">
                    {formatCurrency(d.estimatedMinor)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => clearGuestDraft(idx)}
                  className="rounded-lg p-2 text-[#5C635E] hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          <div className="flex justify-end pt-2">
            <Link
              href="/checkout"
              className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-3 text-sm font-semibold text-[#FAF8F5] hover:bg-[#133C2D]"
            >
              {isEn ? "Proceed to Checkout" : "Lanjut ke Checkout"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
