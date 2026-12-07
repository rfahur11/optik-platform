"use client";

import { useEffect, useRef } from "react";

export const OPTIK_SYNC_CHANNEL = "optik_delta_sync";
export const OPTIK_DATA_INVALIDATED_EVENT = "optik-data-invalidated";

export type SyncTopic = "orders" | "rx_queue" | "lab_jobs" | "inventory" | "settings";

export function triggerLocalDataInvalidation(topic?: SyncTopic | string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(OPTIK_DATA_INVALIDATED_EVENT, {
      detail: { topic, ts: Date.now() },
    })
  );
}

export function broadcastSyncEvent(topic: SyncTopic | string, data?: unknown) {
  triggerLocalDataInvalidation(topic);
  if (typeof BroadcastChannel === "undefined") return;
  try {
    const ch = new BroadcastChannel(OPTIK_SYNC_CHANNEL);
    ch.postMessage({ topic, ts: Date.now(), data });
    ch.close();
  } catch {
    // Ignore if BroadcastChannel is restricted in private mode
  }
}

export function useSmartDeltaSync(params: {
  topic: SyncTopic | string;
  intervalMs?: number;
  onSync: () => void;
}) {
  const onSyncRef = useRef(params.onSync);
  onSyncRef.current = params.onSync;

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        const active = document.activeElement;
        const tag = active?.tagName.toLowerCase();
        const isTyping =
          tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          Boolean(active?.closest('[role="dialog"]'));
        if (!isTyping) {
          onSyncRef.current();
        }
      }
    }, params.intervalMs ?? 12_000);

    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        ch = new BroadcastChannel(OPTIK_SYNC_CHANNEL);
        ch.onmessage = (ev) => {
          if (!ev.data?.topic || ev.data.topic === params.topic) {
            onSyncRef.current();
          }
        };
      } catch {
        // Ignore BroadcastChannel restriction
      }
    }

    return () => {
      clearInterval(interval);
      ch?.close();
    };
  }, [params.topic, params.intervalMs]);
}
