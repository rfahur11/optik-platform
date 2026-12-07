"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Glasses, Plus, Trash2, RefreshCw } from "lucide-react";
import { formatCurrency } from "@/lib/i18n";
import { useI18n } from "@/components/providers/I18nProvider";
import { useOnDataInvalidated } from "@/hooks/useServerlessLiveSync";
import { broadcastSyncEvent } from "@/lib/delta-sync";
import { showToast } from "@/lib/toast";

interface AdminFrameRow {
  id: string;
  slug: string;
  name: string;
  brand: string;
  basePriceMinor: number;
  isActive: boolean;
  material: string;
  shape: string;
  rimType: string;
  totalOnHand: number;
  totalReserved: number;
}

export default function AdminCatalogPage() {
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [state, setState] = useState<"loading" | "unauth" | "ready" | "error">("loading");
  const [items, setItems] = useState<AdminFrameRow[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("Nusantara Eyewear");
  const [price, setPrice] = useState("650000");
  const [sku, setSku] = useState("");
  const [stock, setStock] = useState("15");

  const loadCatalog = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/admin/catalog/frames", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        setState("unauth");
        return;
      }
      if (!res.ok) {
        setState("error");
        return;
      }
      const data = await res.json();
      setItems(data.items ?? []);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useOnDataInvalidated(loadCatalog);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/admin/catalog/frames", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        name,
        brand,
        basePriceMinor: Number(price),
        material: "acetate",
        shape: "square",
        rimType: "full_rim",
        gender: "unisex",
        lensWidthMm: 52,
        bridgeWidthMm: 18,
        templeLengthMm: 145,
        lensHeightMm: 40,
        sku,
        colorName: "Obsidian",
        colorHex: "#1C2420",
        initialStock: Number(stock),
      }),
    });
    if (!res.ok) {
      showToast(isEn ? "Failed to create frame" : "Gagal menambah frame", undefined, "warning");
      return;
    }
    setShowForm(false);
    setSlug("");
    setName("");
    setSku("");
    showToast(isEn ? "Frame added" : "Frame berhasil ditambahkan", undefined, "success");
    broadcastSyncEvent("inventory");
    loadCatalog();
  }

  async function handleStockAdjust(id: string, nextQty: number) {
    const res = await fetch(`/api/v1/admin/catalog/frames/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qtyOnHand: nextQty }),
    });
    if (!res.ok) {
      showToast(isEn ? "Stock update blocked (reserved units)" : "Gagal ubah stok (terkunci pesanan)", undefined, "warning");
      return;
    }
    broadcastSyncEvent("inventory");
    loadCatalog();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/v1/admin/catalog/frames/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409) {
      showToast(
        isEn
          ? "Cannot delete: frame is tied to active orders"
          : "Tidak bisa dihapus: frame terikat pada pesanan aktif",
        undefined,
        "warning"
      );
      return;
    }
    if (!res.ok) {
      showToast(data.error ?? "DELETE_FAILED", undefined, "warning");
      return;
    }
    showToast(
      data.archived
        ? isEn
          ? "Frame archived (past order history preserved)"
          : "Frame diarsipkan (riwayat pesanan terjaga)"
        : isEn
          ? "Frame deleted"
          : "Frame dihapus",
      undefined,
      "success"
    );
    broadcastSyncEvent("inventory");
    loadCatalog();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Glasses className="h-6 w-6 text-[#14532D]" />
          <h1 className="text-2xl font-semibold text-[#133C2D]">
            {isEn ? "Catalog & Branch Stock" : "Manajemen Katalog & Stok"}
          </h1>
        </div>
        {state === "ready" && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-[#FAF8F5] hover:bg-[#133C2D]"
          >
            <Plus className="h-4 w-4" />
            {isEn ? "Add Frame" : "Tambah Frame"}
          </button>
        )}
      </div>

      {state === "loading" && (
        <div className="mt-6 h-48 animate-pulse rounded-xl bg-[#F5EFE6]" />
      )}

      {state === "unauth" && (
        <div className="mt-6 rounded-xl border border-[#E5DDD0] bg-white p-6">
          <p className="text-sm text-[#1C2420]">
            {isEn ? "Staff sign-in required." : "Silakan masuk sebagai staff terlebih dahulu."}
          </p>
          <Link
            href="/admin/login"
            className="mt-3 inline-block rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-[#FAF8F5]"
          >
            {isEn ? "Go to Staff Sign In" : "Masuk Portal Staff"}
          </Link>
        </div>
      )}

      {state === "error" && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <button
            type="button"
            onClick={loadCatalog}
            className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            {isEn ? "Retry" : "Coba Lagi"}
          </button>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-[#E5DDD0] bg-white p-5 sm:grid-cols-3"
        >
          <input value={slug} onChange={(e) => setSlug(e.target.value)} required placeholder="slug-frame-baru" className="rounded border border-[#D6CDC0] px-3 py-2 text-sm" />
          <input value={name} onChange={(e) => setName(e.target.value)} required placeholder={isEn ? "Frame Name" : "Nama Frame"} className="rounded border border-[#D6CDC0] px-3 py-2 text-sm" />
          <input value={brand} onChange={(e) => setBrand(e.target.value)} required placeholder="Brand" className="rounded border border-[#D6CDC0] px-3 py-2 text-sm" />
          <input value={sku} onChange={(e) => setSku(e.target.value)} required placeholder="SKU-001" className="rounded border border-[#D6CDC0] px-3 py-2 text-sm" />
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} required placeholder="650000" className="rounded border border-[#D6CDC0] px-3 py-2 text-sm tabular-nums" />
          <input type="number" value={stock} onChange={(e) => setStock(e.target.value)} required placeholder="15" className="rounded border border-[#D6CDC0] px-3 py-2 text-sm tabular-nums" />
          <button type="submit" className="sm:col-span-3 rounded-lg bg-[#14532D] py-2.5 text-sm font-semibold text-[#FAF8F5]">
            {isEn ? "Save New Frame" : "Simpan Frame Baru"}
          </button>
        </form>
      )}

      {state === "ready" && items.length === 0 && (
        <div className="mt-6 rounded-xl border border-[#E5DDD0] bg-[#F5EFE6] p-8 text-center text-sm text-[#5C635E]">
          {isEn ? "No frames registered yet." : "Belum ada frame terdaftar."}
        </div>
      )}

      {state === "ready" && items.length > 0 && (
        <div className="mt-6 space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD0] bg-white p-4"
            >
              <div>
                <p className="text-sm font-semibold text-[#133C2D]">
                  {item.brand} — {item.name}{" "}
                  {!item.isActive && (
                    <span className="ml-1 rounded bg-[#F5EFE6] px-2 py-0.5 text-xs text-[#5C635E]">
                      {isEn ? "Archived" : "Diarsipkan"}
                    </span>
                  )}
                </p>
                <p className="tabular-nums text-xs text-[#5C635E]">
                  {formatCurrency(item.basePriceMinor)} | On Hand: {item.totalOnHand} | Reserved:{" "}
                  {item.totalReserved}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStockAdjust(item.id, item.totalOnHand + 5)}
                  className="rounded-lg border border-[#D6CDC0] bg-[#F5EFE6] px-3 py-1.5 text-xs font-semibold text-[#133C2D]"
                >
                  +5 {isEn ? "Stock" : "Stok"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                  aria-label={isEn ? "Delete frame" : "Hapus frame"}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
