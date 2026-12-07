"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Package } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";

export default function OrderTrackPage() {
  const router = useRouter();
  const { locale } = useI18n();
  const isEn = locale === "en";
  const [orderCode, setOrderCode] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = orderCode.trim();
    if (!cleaned) return;
    router.push(`/orders/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="flex items-center gap-2">
        <Package className="h-6 w-6 text-[#14532D]" />
        <h1 className="text-2xl font-semibold text-[#133C2D]">
          {isEn ? "Track Order & Optical Lab" : "Lacak Status Pesanan & Lab"}
        </h1>
      </div>
      <p className="mt-1 text-sm text-[#5C635E]">
        {isEn
          ? "Enter your order code (e.g. OPT-...) to check prescription verification and lab progress."
          : "Masukkan nomor pesanan (contoh: OPT-...) untuk memantau verifikasi resep dan proses lab."}
      </p>

      <form onSubmit={handleSearch} className="mt-6 flex gap-2">
        <input
          value={orderCode}
          onChange={(e) => setOrderCode(e.target.value)}
          placeholder="OPT-..."
          className="flex-1 rounded-lg border border-[#D6CDC0] bg-white px-3 py-2.5 text-sm text-[#1C2420]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-medium text-[#FAF8F5] transition-colors hover:bg-[#133C2D]"
        >
          <Search className="h-4 w-4" />
          {isEn ? "Track" : "Lacak"}
        </button>
      </form>
    </div>
  );
}
