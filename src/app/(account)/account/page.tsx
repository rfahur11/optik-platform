"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, Package, Calendar } from "lucide-react";
import { useSmartDeltaSync } from "@/lib/delta-sync";
import { formatCurrency } from "@/lib/i18n";

const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_payment: "Menunggu Pembayaran",
  paid: "Pembayaran Diterima",
  awaiting_rx: "Menunggu Verifikasi Resep",
  in_lab: "Proses Lab Lensa",
  qc_passed: "Lolos Quality Control",
  ready_for_pickup: "Siap Diambil di Cabang",
  shipped: "Dalam Pengiriman",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export default function AccountPage() {
  const [orders, setOrders] = useState<Array<{ id: string; orderNumber: string; status: string; totalMinor: number; currency: string }>>([]);
  const [rxList, setRxList] = useState<Array<{ id: string; label: string; verificationStatus: string }>>([]);
  const fingerprintRef = useRef("");

  const fetchAccountData = useCallback(async () => {
    const [ordRes, rxRes] = await Promise.all([
      fetch("/api/v1/orders"),
      fetch("/api/v1/prescriptions"),
    ]);
    if (ordRes.ok) {
      const data = await ordRes.json();
      if (data.fingerprint !== fingerprintRef.current) {
        fingerprintRef.current = data.fingerprint ?? "";
        setOrders(data.items ?? []);
      }
    }
    if (rxRes.ok) {
      const data = await rxRes.json();
      setRxList(data.items ?? []);
    }
  }, []);

  useEffect(() => {
    fetchAccountData();
  }, [fetchAccountData]);

  useSmartDeltaSync({ topic: "orders", onSync: fetchAccountData });

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-900">Akun &amp; Pelacakan Pesanan</h1>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Package className="h-5 w-5" />
          <h2>Riwayat Pesanan</h2>
        </div>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Belum ada pesanan.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                <div>
                  <p className="font-mono text-sm font-semibold text-slate-900">{o.orderNumber}</p>
                  <p className="text-xs text-slate-600">{ORDER_STATUS_LABELS[o.status] ?? o.status}</p>
                </div>
                <span className="font-mono text-sm font-medium text-slate-900">
                  {formatCurrency(o.totalMinor, o.currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <FileText className="h-5 w-5" />
          <h2>Dompet Resep Tersimpan</h2>
        </div>
        {rxList.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Belum ada resep tersimpan.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {rxList.map((rx) => (
              <div key={rx.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-sm">
                <span className="font-medium text-slate-900">{rx.label}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">
                  {rx.verificationStatus === "approved" ? "Terverifikasi" : "Menunggu Review"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Calendar className="h-5 w-5" />
          <h2>Jadwal Periksa Mata Cabang</h2>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Pemesanan jadwal periksa mata tersedia melalui cabang terdekat Anda.
        </p>
      </section>
    </div>
  );
}
