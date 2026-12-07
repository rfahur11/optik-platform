"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, PackageCheck, Wrench, ShieldCheck } from "lucide-react";
import { broadcastSyncEvent } from "@/lib/delta-sync";
import { formatCurrency, getOrderStatusLabel } from "@/lib/i18n";
import { useI18n } from "@/components/providers/I18nProvider";
import { useOnDataInvalidated } from "@/hooks/useServerlessLiveSync";
import { showToast } from "@/lib/toast";

interface AdminOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalMinor: number;
  currency: string;
}

interface LabJobRow {
  id: string;
  jobCode: string;
  stage: string;
  orderNumber: string;
  paymentStatus: string;
  rxVerificationStatus: string;
  trackingNumber: string | null;
  frameSnapshot: { productName?: string; colorName?: string };
}

export default function AdminOrdersPage() {
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [labJobs, setLabJobs] = useState<LabJobRow[]>([]);

  const fetchAll = useCallback(async () => {
    const [oRes, lRes] = await Promise.all([
      fetch("/api/v1/admin/orders", { cache: "no-store" }),
      fetch("/api/v1/admin/lab-jobs", { cache: "no-store" }),
    ]);
    if (oRes.ok) {
      const oData = await oRes.json();
      setOrders(oData.items ?? []);
    }
    if (lRes.ok) {
      const lData = await lRes.json();
      setLabJobs(lData.items ?? []);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useOnDataInvalidated(fetchAll);

  async function runOrderAction(orderId: string, payload: Record<string, unknown>) {
    const res = await fetch(`/api/v1/admin/orders/${orderId}/fulfillment`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error ?? "ACTION_FAILED", undefined, "warning");
      return;
    }
    broadcastSyncEvent("orders");
    fetchAll();
  }

  async function advanceLabJob(jobId: string, targetStage: string) {
    const payload: Record<string, unknown> = { targetStage };
    if (targetStage === "ready_for_pickup_or_shipped") {
      payload.qcChecklist = {
        powerVerified: true,
        pdVerified: true,
        cosmeticClean: true,
      };
    }

    const res = await fetch(`/api/v1/admin/lab-jobs/${jobId}/transition`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error ?? "LAB_TRANSITION_BLOCKED", undefined, "warning");
      return;
    }
    broadcastSyncEvent("lab_jobs");
    fetchAll();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
      <section>
        <div className="flex items-center gap-2">
          <PackageCheck className="h-6 w-6 text-[#14532D]" />
          <h1 className="text-2xl font-semibold text-[#133C2D]">
            {isEn ? "Payments & Orders" : "Konfirmasi Pembayaran & Pesanan"}
          </h1>
        </div>

        <div className="mt-4 space-y-3">
          {orders.length === 0 ? (
            <p className="rounded-xl border border-[#E5DDD0] bg-[#F5EFE6] p-6 text-sm text-[#5C635E]">
              {isEn ? "No orders queued yet." : "Belum ada pesanan masuk."}
            </p>
          ) : (
            orders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD0] bg-white p-4"
              >
                <div>
                  <p className="font-mono text-sm font-semibold text-[#133C2D]">{o.orderNumber}</p>
                  <p className="text-xs text-[#5C635E]">
                    {getOrderStatusLabel(locale, o.status)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-sm font-semibold text-[#1C2420]">
                    {formatCurrency(o.totalMinor, o.currency)}
                  </span>
                  {o.paymentStatus !== "paid" && (
                    <button
                      type="button"
                      onClick={() => runOrderAction(o.id, { action: "confirm_payment" })}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-medium text-[#FAF8F5] hover:bg-[#133C2D]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isEn ? "Confirm Payment" : "Konfirmasi Bayar"}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section>
        <div className="flex items-center gap-2">
          <Wrench className="h-5 w-5 text-[#14532D]" />
          <h2 className="text-xl font-semibold text-[#133C2D]">
            {isEn ? "Optical Lab Pipeline" : "Pipeline Lab Optik & QC"}
          </h2>
        </div>

        <div className="mt-4 space-y-3">
          {labJobs.length === 0 ? (
            <p className="rounded-xl border border-[#E5DDD0] bg-[#F5EFE6] p-6 text-sm text-[#5C635E]">
              {isEn ? "No active lab jobs." : "Belum ada pekerjaan lab aktif."}
            </p>
          ) : (
            labJobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD0] bg-white p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#133C2D]">
                    {job.jobCode} · {job.orderNumber}
                  </p>
                  <p className="text-xs text-[#5C635E]">
                    {job.frameSnapshot.productName ?? "Frame"} — Tahap:{" "}
                    <strong className="text-[#14532D]">{job.stage}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {job.stage === "queued" && (
                    <button
                      type="button"
                      onClick={() => advanceLabJob(job.id, "lab_edging")}
                      className="rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-medium text-[#FAF8F5]"
                    >
                      {isEn ? "Start Edging" : "Mulai Potong Lensa"}
                    </button>
                  )}
                  {job.stage === "lab_edging" && (
                    <button
                      type="button"
                      onClick={() => advanceLabJob(job.id, "qc_passed")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#133C2D] px-3 py-1.5 text-xs font-medium text-[#FAF8F5]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {isEn ? "Pass QC" : "Lulus QC"}
                    </button>
                  )}
                  {job.stage === "qc_passed" && (
                    <button
                      type="button"
                      onClick={() => advanceLabJob(job.id, "ready_for_pickup_or_shipped")}
                      className="rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-medium text-[#FAF8F5]"
                    >
                      {isEn ? "Ready / Dispatch" : "Siap Diambil / Kirim"}
                    </button>
                  )}
                  {job.stage === "ready_for_pickup_or_shipped" && (
                    <button
                      type="button"
                      onClick={() => advanceLabJob(job.id, "completed")}
                      className="rounded-lg border border-[#14532D] px-3 py-1.5 text-xs font-semibold text-[#14532D]"
                    >
                      {isEn ? "Complete" : "Selesai"}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
