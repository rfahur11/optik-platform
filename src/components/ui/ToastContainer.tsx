"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCircle2, AlertCircle, X } from "lucide-react";
import type { ToastPayload } from "@/lib/toast";

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastPayload[]>([]);

  useEffect(() => {
    function handleToast(event: Event) {
      const customEvent = event as CustomEvent<ToastPayload>;
      if (!customEvent.detail) return;
      const newToast = customEvent.detail;
      setToasts((prev) => [...prev.slice(-4), newToast]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 4500);
    }

    window.addEventListener("optik-toast", handleToast);
    return () => window.removeEventListener("optik-toast", handleToast);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-full max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === "success"
            ? CheckCircle2
            : toast.type === "warning"
            ? AlertCircle
            : Bell;

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-[#333835] bg-[#133C2D] p-3.5 text-[#FAF8F5] shadow-xl backdrop-blur-md transition-all duration-300"
          >
            <div className="mt-0.5 shrink-0 rounded-lg border border-[#F5EFE6]/30 bg-[#FAF8F5]/10 p-1.5 text-[#F5EFE6]">
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1 pr-1">
              {toast.title && (
                <p className="text-xs font-semibold tracking-wide text-[#F5EFE6]">
                  {toast.title}
                </p>
              )}
              <p className="break-words text-xs font-medium leading-relaxed text-[#FAF8F5]/90">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="shrink-0 rounded p-1 text-[#F5EFE6]/70 transition-colors hover:text-[#FAF8F5]"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
