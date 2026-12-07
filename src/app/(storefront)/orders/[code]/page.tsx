"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ShieldCheck, Upload, RefreshCw, PackageCheck, Lock } from "lucide-react";
import { formatCurrency, getOrderStatusLabel, getRxStatusLabel } from "@/lib/i18n";
import { useI18n } from "@/components/providers/I18nProvider";
import { compressImageToWebP } from "@/lib/image-compress";
import { broadcastSyncEvent } from "@/lib/delta-sync";
import { useOnDataInvalidated, useServerlessLiveSync } from "@/hooks/useServerlessLiveSync";
import { showToast } from "@/lib/toast";

interface TrackedOrderData {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    fulfillmentMethod: string;
    totalMinor: number;
    currency: string;
  };
  items: Array<{
    id: string;
    qty: number;
    rxVerificationStatus: string;
    frameSnapshot: { productName?: string; colorName?: string };
    rxSnapshot?: Record<string, unknown> | null;
  }>;
  payment: {
    provider: string;
    status: string;
    proofFileKey: string | null;
  } | null;
  labJobs: Array<{
    id: string;
    jobCode: string;
    stage: string;
    trackingNumber: string | null;
  }>;
}

export default function OrderCodeTrackerPage() {
  const { code } = useParams<{ code: string }>();
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [state, setState] = useState<"loading" | "verify_gate" | "ready" | "error">("loading");
  const [data, setData] = useState<TrackedOrderData | null>(null);
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [clarifyOdSph, setClarifyOdSph] = useState("-1.00");
  const [clarifyOsSph, setClarifyOsSph] = useState("-1.00");
  const [clarifyPd, setClarifyPd] = useState("63");
  const [clarifyFile, setClarifyFile] = useState<File | null>(null);

  const loadOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(code)}`, {
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        setState("verify_gate");
        return;
      }
      if (!res.ok) {
        setState("error");
        return;
      }
      const json = (await res.json()) as TrackedOrderData;
      setData(json);
      setState("ready");
    } catch {
      setState("error");
    }
  }, [code]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useServerlessLiveSync({ enabled: state === "ready", locale });
  useOnDataInvalidated(loadOrder);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setVerifyError(null);
    const res = await fetch(`/api/v1/orders/${encodeURIComponent(code)}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emailOrPhone }),
    });
    if (!res.ok) {
      setVerifyError(
        isEn
          ? "Phone number or email did not match this order."
          : "Email atau nomor telepon tidak cocok dengan pesanan ini."
      );
      return;
    }
    loadOrder();
  }

  async function handleProofUpload(file: File | null) {
    if (!file) return;
    setUploading(true);
    try {
      const optimized = await compressImageToWebP(file);
      const fd = new FormData();
      fd.append("file", optimized);
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(code)}/payment-proof`, {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        showToast(isEn ? "Failed to upload proof" : "Gagal mengunggah bukti", undefined, "warning");
        return;
      }
      showToast(isEn ? "Payment proof submitted" : "Bukti transfer dikirim", undefined, "success");
      broadcastSyncEvent("orders");
      loadOrder();
    } finally {
      setUploading(false);
    }
  }

  async function handleClarifySubmit(orderItemId: string) {
    const fd = new FormData();
    fd.append("orderItemId", orderItemId);
    fd.append("odSph", clarifyOdSph);
    fd.append("osSph", clarifyOsSph);
    fd.append("pdType", "single");
    fd.append("singlePd", clarifyPd);
    if (clarifyFile) {
      const optimized = await compressImageToWebP(clarifyFile);
      fd.append("file", optimized);
    }
    const res = await fetch(`/api/v1/orders/${encodeURIComponent(code)}/rx-clarify`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) {
      showToast(isEn ? "Invalid Rx values" : "Nilai resep tidak valid", undefined, "warning");
      return;
    }
    showToast(isEn ? "Updated Rx sent to optometrist" : "Revisi resep dikirim ke optometris", undefined, "success");
    broadcastSyncEvent("rx_queue");
    loadOrder();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {state === "loading" && (
        <div className="h-48 animate-pulse rounded-xl border border-[#E5DDD0] bg-[#F5EFE6]" />
      )}

      {state === "verify_gate" && (
        <div className="rounded-xl border border-[#E5DDD0] bg-white p-6">
          <div className="flex items-center gap-2 text-[#133C2D]">
            <Lock className="h-5 w-5 text-[#14532D]" />
            <h1 className="text-lg font-semibold">
              {isEn ? `Verify Order ${code}` : `Verifikasi Pesanan ${code}`}
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#5C635E]">
            {isEn
              ? "Enter the email or phone number used at checkout to protect your prescription data."
              : "Masukkan email atau nomor HP saat pemesanan untuk melindungi data resep mata Anda."}
          </p>
          <form onSubmit={handleVerify} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              value={emailOrPhone}
              onChange={(e) => setEmailOrPhone(e.target.value)}
              required
              placeholder={isEn ? "Email or 08xx..." : "Email atau 08xx..."}
              className="flex-1 rounded-lg border border-[#D6CDC0] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-semibold text-[#FAF8F5] hover:bg-[#133C2D]"
            >
              {isEn ? "Verify" : "Verifikasi"}
            </button>
          </form>
          {verifyError && <p className="mt-2 text-xs text-red-700">{verifyError}</p>}
        </div>
      )}

      {state === "error" && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-900">
            {isEn ? "Order not found" : "Pesanan tidak ditemukan"}
          </p>
          <button
            type="button"
            onClick={loadOrder}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm text-white"
          >
            <RefreshCw className="h-4 w-4" />
            {isEn ? "Retry" : "Coba Lagi"}
          </button>
        </div>
      )}

      {state === "ready" && data && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD0] bg-white p-6">
            <div>
              <p className="text-xs font-medium text-[#5C635E]">
                {isEn ? "Order Number" : "Nomor Pesanan"}
              </p>
              <h1 className="text-xl font-semibold text-[#133C2D]">{data.order.orderNumber}</h1>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0EC] px-3 py-1 text-xs font-semibold text-[#133C2D]">
                <PackageCheck className="h-3.5 w-3.5" />
                {getOrderStatusLabel(locale, data.order.status)}
              </span>
              <p className="mt-1 tabular-nums text-sm font-semibold text-[#1C2420]">
                {formatCurrency(data.order.totalMinor, data.order.currency)}
              </p>
            </div>
          </div>

          {data.order.paymentStatus !== "paid" && (
            <div className="rounded-xl border border-[#E5DDD0] bg-[#F5EFE6] p-5">
              <p className="text-sm font-semibold text-[#133C2D]">
                {isEn ? "Upload Payment Proof" : "Unggah Bukti Transfer"}
              </p>
              <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[#14532D]/40 bg-white p-4 text-sm text-[#1C2420]">
                <Upload className="h-4 w-4 text-[#14532D]" />
                <span>
                  {uploading
                    ? isEn
                      ? "Uploading WebP..."
                      : "Mengunggah WebP..."
                    : isEn
                      ? "Choose JPG/PNG/PDF proof file"
                      : "Pilih file bukti transfer (JPG/PNG/PDF)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => handleProofUpload(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          )}

          <div className="space-y-3 rounded-xl border border-[#E5DDD0] bg-white p-6">
            <h2 className="text-base font-semibold text-[#133C2D]">
              {isEn ? "Eyewear Items & Prescription Status" : "Item Kacamata & Status Resep"}
            </h2>
            {data.items.map((item) => (
              <div key={item.id} className="rounded-lg border border-[#E5DDD0] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#133C2D]">
                    {item.frameSnapshot.productName ?? "Frame"} — {item.frameSnapshot.colorName ?? ""}
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EFE6] px-2.5 py-0.5 text-xs font-medium text-[#133C2D]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#14532D]" />
                    {getRxStatusLabel(locale, item.rxVerificationStatus)}
                  </span>
                </div>

                {item.rxVerificationStatus === "needs_clarification" && (
                  <div className="mt-4 space-y-3 rounded-lg bg-[#F5EFE6] p-3 text-xs">
                    <p className="font-semibold text-[#133C2D]">
                      {isEn
                        ? "Optometrist requested prescription clarification:"
                        : "Optometris meminta klarifikasi resep Anda:"}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        value={clarifyOdSph}
                        onChange={(e) => setClarifyOdSph(e.target.value)}
                        placeholder="OD SPH"
                        className="rounded border border-[#D6CDC0] bg-white px-2 py-1.5"
                      />
                      <input
                        value={clarifyOsSph}
                        onChange={(e) => setClarifyOsSph(e.target.value)}
                        placeholder="OS SPH"
                        className="rounded border border-[#D6CDC0] bg-white px-2 py-1.5"
                      />
                      <input
                        value={clarifyPd}
                        onChange={(e) => setClarifyPd(e.target.value)}
                        placeholder="PD mm"
                        className="rounded border border-[#D6CDC0] bg-white px-2 py-1.5"
                      />
                    </div>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => setClarifyFile(e.target.files?.[0] ?? null)}
                      className="block w-full text-xs text-[#5C635E]"
                    />
                    <button
                      type="button"
                      onClick={() => handleClarifySubmit(item.id)}
                      className="rounded-lg bg-[#14532D] px-3 py-1.5 font-semibold text-[#FAF8F5]"
                    >
                      {isEn ? "Resubmit Prescription" : "Kirim Ulang Resep"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
