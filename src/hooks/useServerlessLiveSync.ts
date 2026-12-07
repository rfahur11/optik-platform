"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { SyncPulsePayload } from "@/services/sync";
import type { Locale } from "@/lib/i18n";
import { showToast } from "@/lib/toast";
import {
  OPTIK_DATA_INVALIDATED_EVENT,
  OPTIK_SYNC_CHANNEL,
  triggerLocalDataInvalidation,
} from "@/lib/delta-sync";

export interface UseServerlessLiveSyncOptions {
  enabled?: boolean;
  tenantId?: string;
  intervalMs?: number;
  showToasts?: boolean;
  locale?: Locale;
  onDelta?: (current: SyncPulsePayload, previous: SyncPulsePayload) => void;
}

export function isInputOrModalFocused(): boolean {
  if (typeof document === "undefined") return false;
  const active = document.activeElement;
  if (!active) return false;
  const tag = active.tagName.toLowerCase();
  if (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    active.hasAttribute("contenteditable")
  ) {
    return true;
  }
  if (active.closest('[role="dialog"]') || active.closest("dialog")) {
    return true;
  }
  return false;
}

export function detectDeltaCategory(
  current: SyncPulsePayload,
  prev: SyncPulsePayload,
  locale: Locale = "id"
): string | null {
  const isEn = locale === "en";

  if (current.o[1] > prev.o[1]) {
    return isEn ? "New optical order received" : "Pesanan kacamata baru masuk";
  }
  if (current.o[0] > prev.o[0] || current.o[1] !== prev.o[1]) {
    return isEn ? "Order or payment status updated" : "Status pesanan atau pembayaran diperbarui";
  }
  if (current.r[0] > prev.r[0] || current.r[1] !== prev.r[1]) {
    return isEn ? "Prescription queue updated" : "Antrean verifikasi resep diperbarui";
  }
  if (current.l[0] > prev.l[0] || current.l[1] !== prev.l[1]) {
    return isEn ? "Optical lab stage updated" : "Tahap pengerjaan lab diperbarui";
  }
  if (current.i[0] > prev.i[0] || current.i[1] !== prev.i[1]) {
    return isEn ? "Branch frame stock updated" : "Stok frame cabang diperbarui";
  }
  if (current.t > prev.t) {
    return isEn ? "Store settings updated" : "Pengaturan toko optik diperbarui";
  }

  return null;
}

export function useServerlessLiveSync({
  enabled = true,
  tenantId,
  intervalMs = 10_000,
  showToasts = true,
  locale = "id",
  onDelta,
}: UseServerlessLiveSyncOptions = {}) {
  const router = useRouter();
  const lastFingerprint = useRef<SyncPulsePayload | null>(null);
  const isFetching = useRef(false);

  const checkPulse = useCallback(async () => {
    if (!enabled || typeof document === "undefined") return;
    if (document.visibilityState !== "visible") return;
    if (isInputOrModalFocused()) return;
    if (isFetching.current) return;

    isFetching.current = true;
    try {
      const qs = tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : "";
      const res = await fetch(`/api/sync/pulse${qs}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-store" },
      });
      if (!res.ok) return;

      const current: SyncPulsePayload = await res.json();
      if (!lastFingerprint.current) {
        lastFingerprint.current = current;
        return;
      }

      const prev = lastFingerprint.current;
      const deltaMsg = detectDeltaCategory(current, prev, locale);
      if (deltaMsg) {
        lastFingerprint.current = current;
        router.refresh();
        triggerLocalDataInvalidation();

        if (showToasts) {
          showToast(
            deltaMsg,
            locale === "en" ? "Live Sync" : "Sinkronisasi Otomatis",
            "info"
          );
        }

        if (onDelta) {
          onDelta(current, prev);
        }
      }
    } catch {
      // Transient network hiccup ignored; next interval retries cleanly
    } finally {
      isFetching.current = false;
    }
  }, [enabled, locale, onDelta, router, showToasts, tenantId]);

  useEffect(() => {
    if (!enabled) return;

    checkPulse();

    const timer = setInterval(() => {
      checkPulse();
    }, intervalMs);

    function handleVisibilityOrFocus() {
      if (document.visibilityState === "visible") {
        checkPulse();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);

    let broadcastChannel: BroadcastChannel | null = null;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      try {
        broadcastChannel = new BroadcastChannel(OPTIK_SYNC_CHANNEL);
        broadcastChannel.onmessage = () => {
          triggerLocalDataInvalidation();
          router.refresh();
          checkPulse();
        };
      } catch {
        // Fallback if BroadcastChannel unavailable
      }
    }

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      broadcastChannel?.close();
    };
  }, [checkPulse, enabled, intervalMs, router]);

  return {
    checkNow: checkPulse,
    getLastFingerprint: () => lastFingerprint.current,
  };
}

export function useOnDataInvalidated(callback: () => void) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    function handleInvalidate() {
      callback();
    }
    window.addEventListener(OPTIK_DATA_INVALIDATED_EVENT, handleInvalidate);
    return () => {
      window.removeEventListener(OPTIK_DATA_INVALIDATED_EVENT, handleInvalidate);
    };
  }, [callback]);
}
