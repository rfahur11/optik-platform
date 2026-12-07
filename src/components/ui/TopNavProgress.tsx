"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function TopNavProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const hideRef = useRef<number | null>(null);
  const currentKey = `${pathname}?${searchParams?.toString() ?? ""}`;
  const prevKeyRef = useRef(currentKey);

  const clearTimers = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (hideRef.current !== null) {
      window.clearTimeout(hideRef.current);
      hideRef.current = null;
    }
  };

  const startProgress = () => {
    clearTimers();
    setVisible(true);
    setProgress(22);
    timerRef.current = window.setTimeout(() => {
      setProgress(78);
    }, 120);
    hideRef.current = window.setTimeout(() => {
      setProgress(100);
      window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 180);
    }, 8000);
  };

  useEffect(() => {
    if (prevKeyRef.current !== currentKey) {
      prevKeyRef.current = currentKey;
      clearTimers();
      const raf = window.requestAnimationFrame(() => {
        setProgress(100);
        hideRef.current = window.setTimeout(() => {
          setVisible(false);
          setProgress(0);
        }, 180);
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [currentKey]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        !href.startsWith("/") ||
        href.startsWith("//") ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      ) {
        return;
      }
      if (href === pathname || href === currentKey) return;
      startProgress();
    };

    const handleCustomStart = () => startProgress();

    document.addEventListener("click", handleClick, true);
    window.addEventListener("optik:nav-start", handleCustomStart);
    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("optik:nav-start", handleCustomStart);
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, currentKey]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2.5px] bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-[#133C2D] via-[#14532D] to-[#10B981] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
