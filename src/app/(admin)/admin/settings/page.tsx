"use client";

import { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { broadcastSyncEvent } from "@/lib/delta-sync";

export default function AdminSettingsPage() {
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [name, setName] = useState("Optik Nusantara");
  const [brandPrimary, setBrandPrimary] = useState("#133C2D");
  const [brandAccent, setBrandAccent] = useState("#14532D");
  const [currency, setCurrency] = useState<"IDR" | "USD" | "SGD">("IDR");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.tenant) return;
        setName(data.tenant.name);
        if (data.tenant.themeConfig?.brandPrimary) setBrandPrimary(data.tenant.themeConfig.brandPrimary);
        if (data.tenant.themeConfig?.brandAccent) setBrandAccent(data.tenant.themeConfig.brandAccent);
        if (data.tenant.commerceConfig?.currency) setCurrency(data.tenant.commerceConfig.currency);
      })
      .catch(() => undefined);
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    const res = await fetch("/api/v1/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        themeConfig: { brandPrimary, brandAccent },
        commerceConfig: { currency },
      }),
    });
    if (res.ok) {
      broadcastSyncEvent("settings");
    }
    setStatusMsg(
      res.ok
        ? isEn
          ? "White-label settings saved."
          : "Pengaturan white-label disimpan."
        : isEn
          ? "Failed to save settings."
          : "Gagal menyimpan pengaturan."
    );
  }

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <div className="flex items-center gap-2">
        <Settings className="h-6 w-6 text-[#14532D]" />
        <h1 className="text-2xl font-semibold text-[#133C2D]">
          {isEn ? "White-Label Store Settings" : "Pengaturan White-Label Toko"}
        </h1>
      </div>

      <div className="space-y-4 rounded-xl border border-[#E5DDD0] bg-white p-6">
        <label className="block text-xs font-medium text-[#1C2420]">
          {isEn ? "Store Brand Name" : "Nama Toko"}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#D6CDC0] px-3 py-2 text-sm"
          />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block text-xs font-medium text-[#1C2420]">
            {isEn ? "Primary Color" : "Warna Utama"}
            <input
              type="color"
              value={brandPrimary}
              onChange={(e) => setBrandPrimary(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#D6CDC0]"
            />
          </label>
          <label className="block text-xs font-medium text-[#1C2420]">
            {isEn ? "Accent Color" : "Warna Aksen"}
            <input
              type="color"
              value={brandAccent}
              onChange={(e) => setBrandAccent(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#D6CDC0]"
            />
          </label>
        </div>
        <label className="block text-xs font-medium text-[#1C2420]">
          {isEn ? "Currency" : "Mata Uang"}
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as "IDR" | "USD" | "SGD")}
            className="mt-1 w-full rounded-lg border border-[#D6CDC0] bg-white px-3 py-2 text-sm"
          >
            <option value="IDR">IDR (Rupiah)</option>
            <option value="USD">USD</option>
            <option value="SGD">SGD</option>
          </select>
        </label>
      </div>

      {statusMsg && (
        <p className="rounded-lg bg-[#E8F0EC] p-3 text-sm text-[#133C2D]">{statusMsg}</p>
      )}

      <button
        type="submit"
        className="w-full rounded-lg bg-[#14532D] py-3 text-sm font-semibold text-[#FAF8F5] hover:bg-[#133C2D]"
      >
        {isEn ? "Save Settings" : "Simpan Pengaturan"}
      </button>
    </form>
  );
}
