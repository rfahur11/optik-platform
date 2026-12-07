import { Suspense } from "react";
import { FrameCatalogClient } from "@/components/storefront/FrameCatalogClient";

export default function FramesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-500">Memuat katalog...</div>}>
      <FrameCatalogClient />
    </Suspense>
  );
}
