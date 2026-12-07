"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Upload, Building2 } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { compressImageToWebP } from "@/lib/image-compress";
import { broadcastSyncEvent } from "@/lib/delta-sync";

interface BranchOption {
  id: string;
  code: string;
  name: string;
}

interface BankAccount {
  bank: string;
  accountNumber: string;
  accountName: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [branchId, setBranchId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"manual_transfer" | "pay_at_branch">("manual_transfer");
  const [fulfillmentMethod, setFulfillmentMethod] = useState<"delivery" | "branch_pickup">("branch_pickup");
  const [address, setAddress] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/v1/catalog/branches")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setBranches(data.branches ?? []);
        setBankAccounts(data.bankAccounts ?? []);
        if (data.branches?.[0]?.id) setBranchId(data.branches[0].id);
      })
      .catch(() => {});
  }, []);

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!branchId) {
      setErrorMsg(isEn ? "Select a fulfillment branch." : "Pilih cabang optik terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          fulfillmentBranchId: branchId,
          fulfillmentMethod,
          paymentMethod,
          shippingAddress: fulfillmentMethod === "delivery" ? { street: address } : null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          res.status === 401
            ? isEn
              ? "Please sign in via Account before placing your order."
              : "Silakan masuk melalui menu Akun sebelum membuat pesanan."
            : data.error ?? "CHECKOUT_FAILED"
        );
        return;
      }

      const orderNumber = data.order?.orderNumber;
      if (orderNumber && paymentMethod === "manual_transfer" && proofFile) {
        const optimized = await compressImageToWebP(proofFile);
        const fd = new FormData();
        fd.append("file", optimized);
        await fetch(`/api/v1/orders/${encodeURIComponent(orderNumber)}/payment-proof`, {
          method: "POST",
          body: fd,
        });
      }

      broadcastSyncEvent("orders");
      if (orderNumber) {
        router.push(`/orders/${encodeURIComponent(orderNumber)}`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleCheckoutSubmit} className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <div className="flex items-center gap-2">
        <CreditCard className="h-6 w-6 text-[#14532D]" />
        <h1 className="text-2xl font-semibold text-[#133C2D]">Checkout</h1>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E5DDD0] bg-white p-5">
        <label className="block text-sm font-semibold text-[#133C2D]">
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="h-4 w-4 text-[#14532D]" />
            {isEn ? "Fulfillment Branch" : "Cabang Optik Pemroses"}
          </span>
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="mt-2 w-full rounded-lg border border-[#D6CDC0] bg-white px-3 py-2 text-sm text-[#1C2420]"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E5DDD0] bg-white p-5">
        <p className="text-sm font-semibold text-[#133C2D]">
          {isEn ? "Fulfillment Method" : "Metode Pengambilan"}
        </p>
        <div className="flex gap-3">
          {(["branch_pickup", "delivery"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFulfillmentMethod(m)}
              className={`flex-1 rounded-lg border py-2.5 text-sm font-medium transition-colors ${
                fulfillmentMethod === m
                  ? "border-[#14532D] bg-[#14532D] text-[#FAF8F5]"
                  : "border-[#D6CDC0] text-[#1C2420]"
              }`}
            >
              {m === "branch_pickup"
                ? isEn
                  ? "Branch Pickup"
                  : "Ambil di Cabang"
                : isEn
                  ? "Courier Delivery"
                  : "Kirim ke Alamat"}
            </button>
          ))}
        </div>

        {fulfillmentMethod === "delivery" && (
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows={2}
            required
            placeholder={isEn ? "Full delivery street address..." : "Alamat lengkap pengiriman..."}
            className="w-full rounded-lg border border-[#D6CDC0] p-2.5 text-sm"
          />
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-[#E5DDD0] bg-white p-5">
        <p className="text-sm font-semibold text-[#133C2D]">
          {isEn ? "Payment Method" : "Metode Pembayaran"}
        </p>
        <div className="flex gap-3">
          {(["manual_transfer", "pay_at_branch"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPaymentMethod(p)}
              className={`flex-1 rounded-lg border py-2.5 text-sm font-medium transition-colors ${
                paymentMethod === p
                  ? "border-[#14532D] bg-[#E8F0EC] text-[#133C2D]"
                  : "border-[#D6CDC0] text-[#1C2420]"
              }`}
            >
              {p === "manual_transfer"
                ? isEn
                  ? "Bank Transfer"
                  : "Transfer Bank Manual"
                : isEn
                  ? "Pay at Branch"
                  : "Bayar di Cabang"}
            </button>
          ))}
        </div>

        {paymentMethod === "manual_transfer" && (
          <div className="space-y-3 pt-2">
            {bankAccounts.length > 0 && (
              <div className="rounded-lg bg-[#F5EFE6] p-3 text-xs text-[#133C2D]">
                {bankAccounts.map((b) => (
                  <p key={b.accountNumber} className="tabular-nums">
                    <strong>{b.bank}</strong>: {b.accountNumber} ({b.accountName})
                  </p>
                ))}
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[#D6CDC0] p-4 text-sm text-[#5C635E]">
              <Upload className="h-4 w-4 text-[#14532D]" />
              <span>
                {proofFile
                  ? proofFile.name
                  : isEn
                    ? "Attach Transfer Proof (optional now, JPG/PNG/PDF)"
                    : "Unggah Bukti Transfer (opsional sekarang, JPG/PNG/PDF)"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        )}
      </div>

      {errorMsg && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-[#14532D] py-3 text-sm font-semibold text-[#FAF8F5] transition-colors hover:bg-[#133C2D] disabled:opacity-60"
      >
        {submitting
          ? isEn
            ? "Processing Order..."
            : "Memproses Pesanan..."
          : isEn
            ? "Place Order"
            : "Buat Pesanan"}
      </button>
    </form>
  );
}
