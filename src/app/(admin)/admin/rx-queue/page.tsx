"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { broadcastSyncEvent } from "@/lib/delta-sync";
import { getRxStatusLabel } from "@/lib/i18n";
import { useI18n } from "@/components/providers/I18nProvider";
import { useOnDataInvalidated } from "@/hooks/useServerlessLiveSync";
import { showToast } from "@/lib/toast";

interface QueueItem {
  orderItemId: string;
  orderNumber: string;
  rxVerificationStatus: string;
  rxSnapshot: Record<string, unknown> | null;
}

export default function RxQueuePage() {
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [items, setItems] = useState<QueueItem[]>([]);
  const [selected, setSelected] = useState<QueueItem | null>(null);

  const fetchQueue = useCallback(async () => {
    const res = await fetch("/api/v1/admin/rx-queue", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setItems(data.items ?? []);
    if (!selected && data.items?.length) setSelected(data.items[0]);
  }, [selected]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  useOnDataInvalidated(fetchQueue);

  async function submitDecision(decision: "approved" | "needs_clarification" | "rejected") {
    if (!selected) return;
    const res = await fetch(`/api/v1/admin/order-items/${selected.orderItemId}/rx-verify`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    if (!res.ok) {
      showToast(isEn ? "Failed to update Rx status" : "Gagal menyimpan verifikasi resep", undefined, "warning");
      return;
    }
    broadcastSyncEvent("rx_queue");
    broadcastSyncEvent("orders");
    setSelected(null);
    fetchQueue();
  }

  const documentKey = selected?.rxSnapshot?.documentKey as string | undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-[#133C2D]">
        {isEn ? "Optometrist Prescription Queue" : "Antrean Verifikasi Resep (Optometris)"}
      </h1>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-2 rounded-xl border border-[#E5DDD0] bg-white p-4">
          {items.length === 0 ? (
            <p className="text-sm text-[#5C635E]">
              {isEn ? "No prescriptions waiting." : "Tidak ada resep menunggu verifikasi."}
            </p>
          ) : (
            items.map((item) => (
              <button
                key={item.orderItemId}
                type="button"
                onClick={() => setSelected(item)}
                className={`w-full rounded-lg border p-3 text-left text-sm transition-colors ${
                  selected?.orderItemId === item.orderItemId
                    ? "border-[#14532D] bg-[#E8F0EC]"
                    : "border-[#E5DDD0] bg-white"
                }`}
              >
                <p className="font-mono font-semibold text-[#133C2D]">{item.orderNumber}</p>
                <p className="text-xs text-[#5C635E]">
                  {getRxStatusLabel(locale, item.rxVerificationStatus)}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-6 lg:col-span-2">
          {!selected ? (
            <p className="text-sm text-[#5C635E]">
              {isEn
                ? "Select an order on the left to review prescription values."
                : "Pilih pesanan di sebelah kiri untuk memverifikasi resep."}
            </p>
          ) : (
            <div className="space-y-4">
              <h2 className="font-mono text-lg font-semibold text-[#133C2D]">
                {selected.orderNumber}
              </h2>
              {documentKey && (
                <a
                  href={`/api/files/${documentKey}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block rounded-lg border border-[#14532D] bg-[#F5EFE6] px-3 py-1.5 text-xs font-semibold text-[#133C2D]"
                >
                  {isEn ? "Open Uploaded Rx Document" : "Buka Dokumen Resep Terunggah"}
                </a>
              )}
              <pre className="overflow-x-auto rounded-lg bg-[#F5EFE6] p-4 text-xs text-[#1C2420]">
                {JSON.stringify(selected.rxSnapshot ?? {}, null, 2)}
              </pre>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => submitDecision("approved")}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-[#FAF8F5]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isEn ? "Approve Rx" : "Setujui Resep"}
                </button>
                <button
                  type="button"
                  onClick={() => submitDecision("needs_clarification")}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white"
                >
                  <AlertTriangle className="h-4 w-4" />
                  {isEn ? "Request Clarification" : "Minta Klarifikasi"}
                </button>
                <button
                  type="button"
                  onClick={() => submitDecision("rejected")}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white"
                >
                  <XCircle className="h-4 w-4" />
                  {isEn ? "Decline Rx" : "Tolak Resep"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
