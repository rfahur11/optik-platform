"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, AlertCircle, Ruler, Upload, ShoppingBag, Stethoscope } from "lucide-react";
import { formatCurrency } from "@/lib/i18n";
import { useI18n } from "@/components/providers/I18nProvider";
import { compressImageToWebP } from "@/lib/image-compress";
import { showToast } from "@/lib/toast";

interface LensPkg {
  id: string;
  name: string;
  lensType: string;
  refractiveIndex: string;
  priceMinor: number;
  minFrameHeightMm: number;
}

interface Coating {
  id: string;
  name: string;
  priceMinor: number;
  compatibleLensTypes: string[];
}

export function LensWizardClient({
  frame,
  variants,
  lensPackages,
  coatings,
  currency = "IDR",
}: {
  frame: {
    id: string;
    name: string;
    brand: string;
    basePriceMinor: number;
    lensWidthMm: number;
    bridgeWidthMm: number;
    templeLengthMm: number;
    lensHeightMm: number;
    rxCapable: boolean;
  };
  variants: Array<{ id: string; colorName: string; colorHex: string; priceDeltaMinor: number }>;
  lensPackages: LensPkg[];
  coatings: Coating[];
  currency?: string;
}) {
  const router = useRouter();
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [lensType, setLensType] = useState<string>("single_vision");
  const [lensPackageId, setLensPackageId] = useState<string>(lensPackages[0]?.id ?? "");
  const [selectedCoatings, setSelectedCoatings] = useState<string[]>([]);
  const [rxMode, setRxMode] = useState<"manual" | "upload" | "consult">("manual");

  const [odSph, setOdSph] = useState("-1.00");
  const [odCyl, setOdCyl] = useState("0");
  const [odAxis, setOdAxis] = useState("");
  const [odAdd, setOdAdd] = useState("");
  const [osSph, setOsSph] = useState("-1.00");
  const [osCyl, setOsCyl] = useState("0");
  const [osAxis, setOsAxis] = useState("");
  const [osAdd, setOsAdd] = useState("");
  const [pdType, setPdType] = useState<"single" | "dual">("single");
  const [singlePd, setSinglePd] = useState("63");
  const [odPd, setOdPd] = useState("31.5");
  const [osPd, setOsPd] = useState("31.5");

  const [rxFile, setRxFile] = useState<File | null>(null);
  const [uploadedRxKey, setUploadedRxKey] = useState<string | null>(null);
  const [validationMsg, setValidationMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedVariant = variants.find((v) => v.id === variantId);
  const selectedPkg = lensPackages.find((p) => p.id === lensPackageId);
  const coatingsSum = coatings
    .filter((c) => selectedCoatings.includes(c.id))
    .reduce((sum, c) => sum + c.priceMinor, 0);

  const totalMinor =
    frame.basePriceMinor +
    (selectedVariant?.priceDeltaMinor ?? 0) +
    (lensType === "frame_only" ? 0 : selectedPkg?.priceMinor ?? 0) +
    (lensType === "frame_only" ? 0 : coatingsSum);

  function buildRxPayload() {
    if (lensType === "frame_only" || rxMode === "consult") return null;
    const odCylNum = Number(odCyl) || 0;
    const osCylNum = Number(osCyl) || 0;
    return {
      label: isEn ? "Wizard Prescription" : "Resep Konfigurator",
      rxCategory: "eyeglasses" as const,
      pdType,
      singlePd: pdType === "single" ? Number(singlePd) : null,
      odPd: pdType === "dual" ? Number(odPd) : null,
      osPd: pdType === "dual" ? Number(osPd) : null,
      od: {
        sph: Number(odSph) || 0,
        cyl: odCylNum,
        axis: odCylNum !== 0 && odAxis ? Number(odAxis) : null,
        add: odAdd ? Number(odAdd) : null,
      },
      os: {
        sph: Number(osSph) || 0,
        cyl: osCylNum,
        axis: osCylNum !== 0 && osAxis ? Number(osAxis) : null,
        add: osAdd ? Number(osAdd) : null,
      },
      documentKey: uploadedRxKey,
      rxMode,
    };
  }

  async function handleRxFilePick(file: File | null) {
    setRxFile(file);
    setUploadedRxKey(null);
    if (!file) return;
    try {
      const optimized = await compressImageToWebP(file);
      const fd = new FormData();
      fd.append("file", optimized);
      const res = await fetch("/api/v1/prescriptions/upload", { method: "POST", body: fd });
      if (res.ok) {
        const data = await res.json();
        setUploadedRxKey(data.key);
        showToast(
          isEn ? "Prescription file uploaded securely" : "Berkas resep berhasil diunggah",
          undefined,
          "success"
        );
      }
    } catch {
      // Guest user can still attach file during authenticated checkout or re-upload
    }
  }

  async function validateConfig(): Promise<boolean> {
    setValidationMsg(null);
    const res = await fetch("/api/v1/optical/validate-configuration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: frame.id,
        variantId,
        lensPackageId: lensType === "frame_only" ? null : lensPackageId,
        coatingIds: lensType === "frame_only" ? [] : selectedCoatings,
        rx: buildRxPayload(),
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.valid) {
      setValidationMsg({
        ok: false,
        text: (data.errors ?? [data.error ?? "Configuration error"]).join("; "),
      });
      return false;
    }
    setValidationMsg({
      ok: true,
      text: isEn
        ? "Configuration verified and ready for cart."
        : "Konfigurasi valid & siap ditambahkan ke keranjang.",
    });
    return true;
  }

  async function handleAddToCart() {
    setSubmitting(true);
    try {
      const valid = await validateConfig();
      if (!valid) return;

      const payload = {
        variantId,
        qty: 1,
        lensPackageId: lensType === "frame_only" ? null : lensPackageId,
        coatingIds: lensType === "frame_only" ? [] : selectedCoatings,
        inlineRx:
          lensType === "frame_only"
            ? null
            : rxMode === "consult"
              ? { mode: "optometrist_consult" }
              : buildRxPayload(),
      };

      const res = await fetch("/api/v1/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        // Strictly browser-local pre-checkout cart draft for guest browsing
        const existing = JSON.parse(localStorage.getItem("optik_guest_cart_draft") ?? "[]");
        existing.push({
          ...payload,
          frameName: frame.name,
          variantColor: selectedVariant?.colorName,
          estimatedMinor: totalMinor,
        });
        localStorage.setItem("optik_guest_cart_draft", JSON.stringify(existing));
        showToast(
          isEn ? "Saved to cart draft — sign in to checkout" : "Disimpan ke draf keranjang — masuk untuk checkout",
          undefined,
          "info"
        );
        router.push("/cart");
        return;
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setValidationMsg({ ok: false, text: err.error ?? "CART_ADD_FAILED" });
        return;
      }

      showToast(isEn ? "Added to cart" : "Ditambahkan ke keranjang", undefined, "success");
      router.push("/cart");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-[#E5DDD0] bg-[#F5EFE6] text-[#5C635E]">
            <span className="text-sm font-medium text-[#133C2D]">
              {frame.brand} — {frame.name}
            </span>
          </div>
          <div className="rounded-xl border border-[#E5DDD0] bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#133C2D]">
              <Ruler className="h-4 w-4 text-[#14532D]" />
              {isEn ? "Frame Dimensions (mm)" : "Ukuran Frame (mm)"}
            </div>
            <p className="mt-2 tabular-nums text-sm text-[#1C2420]">
              {frame.lensWidthMm} □ {frame.bridgeWidthMm} — {frame.templeLengthMm}{" "}
              <span className="text-[#5C635E]">
                ({isEn ? "Lens Height" : "Tinggi Lensa"}: {frame.lensHeightMm}mm)
              </span>
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-4">
            <div>
              <p className="text-xs font-medium text-[#5C635E]">{frame.brand}</p>
              <h1 className="text-xl font-semibold text-[#133C2D]">{frame.name}</h1>
            </div>
            <span className="tabular-nums text-lg font-semibold text-[#14532D]">
              {formatCurrency(totalMinor, currency)}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  v.id === variantId
                    ? "border-[#14532D] bg-[#14532D] text-[#FAF8F5]"
                    : "border-[#D6CDC0] bg-white text-[#1C2420] hover:bg-[#F5EFE6]"
                }`}
              >
                {v.colorName}
              </button>
            ))}
          </div>

          <div className="mt-6 flex gap-2 text-xs font-medium">
            {[1, 2, 3, 4].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s as 1 | 2 | 3 | 4)}
                className={`flex-1 rounded-lg py-2 transition-colors ${
                  step === s
                    ? "bg-[#14532D] text-[#FAF8F5]"
                    : "bg-[#F5EFE6] text-[#5C635E] hover:text-[#133C2D]"
                }`}
              >
                {isEn ? `Step ${s}` : `Tahap ${s}`}
              </button>
            ))}
          </div>

          {step === 1 && (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium text-[#133C2D]">
                {isEn ? "1. Select Lens Usage" : "1. Pilih Tipe Lensa"}
              </p>
              {(["frame_only", "single_vision", "progressive"] as const).map((type) => {
                const disabled = type === "progressive" && frame.lensHeightMm < 28;
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={disabled}
                    onClick={() => setLensType(type)}
                    className={`w-full rounded-lg border p-3 text-left text-sm transition-colors ${
                      lensType === type
                        ? "border-[#14532D] bg-[#E8F0EC] text-[#133C2D]"
                        : "border-[#E5DDD0] bg-white text-[#1C2420]"
                    } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    {type === "frame_only"
                      ? isEn
                        ? "Frame Only"
                        : "Frame Saja"
                      : type === "single_vision"
                        ? isEn
                          ? "Single Vision (Distance / Reading)"
                          : "Single Vision (Jauh / Baca)"
                        : isEn
                          ? "Progressive (Multi-Focal)"
                          : "Progresif (Multi-Fokus)"}
                  </button>
                );
              })}
            </div>
          )}

          {step === 2 && (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium text-[#133C2D]">
                {isEn ? "2. Select Lens Index" : "2. Pilih Indeks Lensa"}
              </p>
              {lensType === "frame_only" ? (
                <p className="rounded-lg bg-[#F5EFE6] p-3 text-xs text-[#5C635E]">
                  {isEn ? "No lens selected (Frame Only)." : "Tanpa lensa resep (Frame Saja)."}
                </p>
              ) : (
                lensPackages
                  .filter((p) => p.lensType === lensType)
                  .map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setLensPackageId(pkg.id)}
                      className={`flex w-full items-center justify-between rounded-lg border p-3 text-sm ${
                        lensPackageId === pkg.id
                          ? "border-[#14532D] bg-[#E8F0EC] text-[#133C2D]"
                          : "border-[#E5DDD0] bg-white text-[#1C2420]"
                      }`}
                    >
                      <span>{pkg.name}</span>
                      <span className="tabular-nums font-medium">
                        {formatCurrency(pkg.priceMinor, currency)}
                      </span>
                    </button>
                  ))
              )}
            </div>
          )}

          {step === 3 && (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium text-[#133C2D]">
                {isEn ? "3. Lens Coatings" : "3. Lapisan Tambahan (Coating)"}
              </p>
              {coatings.map((c) => {
                const active = selectedCoatings.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={lensType === "frame_only"}
                    onClick={() =>
                      setSelectedCoatings(
                        active ? selectedCoatings.filter((id) => id !== c.id) : [...selectedCoatings, c.id]
                      )
                    }
                    className={`flex w-full items-center justify-between rounded-lg border p-3 text-sm ${
                      active
                        ? "border-[#14532D] bg-[#E8F0EC] text-[#133C2D]"
                        : "border-[#E5DDD0] bg-white text-[#1C2420]"
                    } ${lensType === "frame_only" ? "opacity-50" : ""}`}
                  >
                    <span>{c.name}</span>
                    <span className="tabular-nums font-medium">
                      {formatCurrency(c.priceMinor, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {step === 4 && (
            <div className="mt-4 space-y-3">
              <p className="text-sm font-medium text-[#133C2D]">
                {isEn ? "4. Prescription & PD" : "4. Resep Mata & PD"}
              </p>
              {lensType === "frame_only" ? (
                <p className="rounded-lg bg-[#F5EFE6] p-3 text-xs text-[#5C635E]">
                  {isEn ? "Frame only requires no prescription." : "Mode Frame Saja tidak memerlukan resep."}
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setRxMode("manual")}
                      className={`rounded-lg border px-2 py-2 font-medium ${
                        rxMode === "manual"
                          ? "border-[#14532D] bg-[#E8F0EC] text-[#133C2D]"
                          : "border-[#D6CDC0] text-[#5C635E]"
                      }`}
                    >
                      {isEn ? "Manual OD/OS" : "Input Manual"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRxMode("upload")}
                      className={`rounded-lg border px-2 py-2 font-medium ${
                        rxMode === "upload"
                          ? "border-[#14532D] bg-[#E8F0EC] text-[#133C2D]"
                          : "border-[#D6CDC0] text-[#5C635E]"
                      }`}
                    >
                      {isEn ? "Upload Rx" : "Unggah Resep"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRxMode("consult")}
                      className={`rounded-lg border px-2 py-2 font-medium ${
                        rxMode === "consult"
                          ? "border-[#14532D] bg-[#E8F0EC] text-[#133C2D]"
                          : "border-[#D6CDC0] text-[#5C635E]"
                      }`}
                    >
                      {isEn ? "Optometrist Consult" : "Konsultasi Cabang"}
                    </button>
                  </div>

                  {rxMode === "consult" && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#E5DDD0] bg-[#F5EFE6] p-3 text-xs text-[#133C2D]">
                      <Stethoscope className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        {isEn
                          ? "Use your existing verified Rx or take an eye exam at our branch before lens edging."
                          : "Gunakan resep tersimpan Anda atau jadwalkan periksa mata dengan optometris di cabang."}
                      </span>
                    </div>
                  )}

                  {rxMode === "upload" && (
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[#D6CDC0] bg-[#FAF8F5] p-3 text-xs text-[#1C2420]">
                      <Upload className="h-4 w-4 text-[#14532D]" />
                      <span>
                        {rxFile
                          ? `${rxFile.name}${uploadedRxKey ? " (WebP siap)" : ""}`
                          : isEn
                            ? "Select Prescription Image or PDF"
                            : "Pilih Foto Resep atau PDF (Otomatis WebP)"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        className="hidden"
                        onChange={(e) => handleRxFilePick(e.target.files?.[0] ?? null)}
                      />
                    </label>
                  )}

                  {rxMode !== "consult" && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        <label className="text-[#5C635E]">
                          OD SPH
                          <input value={odSph} onChange={(e) => setOdSph(e.target.value)} className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                        </label>
                        <label className="text-[#5C635E]">
                          OD CYL
                          <input value={odCyl} onChange={(e) => setOdCyl(e.target.value)} className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                        </label>
                        <label className="text-[#5C635E]">
                          OD AXIS
                          <input value={odAxis} onChange={(e) => setOdAxis(e.target.value)} placeholder="1-180" className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                        </label>
                        <label className="text-[#5C635E]">
                          OD ADD
                          <input value={odAdd} onChange={(e) => setOdAdd(e.target.value)} placeholder="+1.50" className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                        </label>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        <label className="text-[#5C635E]">
                          OS SPH
                          <input value={osSph} onChange={(e) => setOsSph(e.target.value)} className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                        </label>
                        <label className="text-[#5C635E]">
                          OS CYL
                          <input value={osCyl} onChange={(e) => setOsCyl(e.target.value)} className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                        </label>
                        <label className="text-[#5C635E]">
                          OS AXIS
                          <input value={osAxis} onChange={(e) => setOsAxis(e.target.value)} placeholder="1-180" className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                        </label>
                        <label className="text-[#5C635E]">
                          OS ADD
                          <input value={osAdd} onChange={(e) => setOsAdd(e.target.value)} placeholder="+1.50" className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <label className="text-[#5C635E]">
                          PD Mode
                          <select
                            value={pdType}
                            onChange={(e) => setPdType(e.target.value === "dual" ? "dual" : "single")}
                            className="mt-1 w-full rounded border border-[#D6CDC0] bg-white px-2 py-1.5 text-sm"
                          >
                            <option value="single">Single PD</option>
                            <option value="dual">Dual PD</option>
                          </select>
                        </label>
                        {pdType === "single" ? (
                          <label className="col-span-2 text-[#5C635E]">
                            PD (mm)
                            <input value={singlePd} onChange={(e) => setSinglePd(e.target.value)} className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                          </label>
                        ) : (
                          <>
                            <label className="text-[#5C635E]">
                              OD PD
                              <input value={odPd} onChange={(e) => setOdPd(e.target.value)} className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                            </label>
                            <label className="text-[#5C635E]">
                              OS PD
                              <input value={osPd} onChange={(e) => setOsPd(e.target.value)} className="mt-1 w-full rounded border border-[#D6CDC0] px-2 py-1.5 text-sm tabular-nums" />
                            </label>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {validationMsg && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-lg p-3 text-xs ${
                validationMsg.ok
                  ? "bg-[#E8F0EC] text-[#133C2D]"
                  : "bg-red-50 text-red-900"
              }`}
            >
              {validationMsg.ok ? (
                <Check className="h-4 w-4 shrink-0 text-[#14532D]" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              )}
              <span>{validationMsg.text}</span>
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={validateConfig}
              className="rounded-lg border border-[#14532D] bg-[#F5EFE6] py-3 text-sm font-semibold text-[#133C2D] transition-colors hover:bg-[#EAE1D3]"
            >
              {isEn ? "Validate Fit & Rx" : "Validasi Lensa"}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleAddToCart}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14532D] py-3 text-sm font-semibold text-[#FAF8F5] transition-colors hover:bg-[#133C2D] disabled:opacity-60"
            >
              <ShoppingBag className="h-4 w-4" />
              {submitting
                ? isEn
                  ? "Saving..."
                  : "Menyimpan..."
                : isEn
                  ? "Add to Cart"
                  : "Tambah ke Keranjang"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
