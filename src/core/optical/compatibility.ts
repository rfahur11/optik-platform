import type { PrescriptionInput } from "@/schemas";

export interface FrameCompatInput {
  rimType: "full_rim" | "semi_rimless" | "rimless";
  lensHeightMm: number;
  rxCapable: boolean;
}

export interface LensPackageCompatInput {
  lensType: "frame_only" | "single_vision" | "bifocal" | "progressive" | "reading";
  refractiveIndex: number;
  minSph: number;
  maxSph: number;
  maxCyl: number;
  minFrameHeightMm: number;
  allowedRimTypes: string[];
}

export interface CoatingCompatInput {
  code: string;
  name: string;
  compatibleLensTypes: string[];
}

export interface CompatibilityResult {
  compatible: boolean;
  reasons: string[];
}

export function checkOpticalCompatibility(params: {
  frame: FrameCompatInput;
  lensPackage: LensPackageCompatInput | null;
  coatings?: CoatingCompatInput[];
  rx?: PrescriptionInput | null;
}): CompatibilityResult {
  const reasons: string[] = [];
  const { frame, lensPackage, coatings = [], rx } = params;

  if (!lensPackage || lensPackage.lensType === "frame_only") {
    return { compatible: true, reasons };
  }

  if (!frame.rxCapable) {
    reasons.push("Selected frame is not compatible with prescription lenses");
    return { compatible: false, reasons };
  }

  if (!lensPackage.allowedRimTypes.includes(frame.rimType)) {
    reasons.push(`Lens package is not compatible with ${frame.rimType} frames`);
  }

  if (
    (lensPackage.lensType === "progressive" || lensPackage.lensType === "bifocal") &&
    frame.lensHeightMm < lensPackage.minFrameHeightMm
  ) {
    reasons.push(
      `Frame lens height (${frame.lensHeightMm}mm) is below minimum ${lensPackage.minFrameHeightMm}mm required for ${lensPackage.lensType}`
    );
  }

  for (const coating of coatings) {
    if (!coating.compatibleLensTypes.includes(lensPackage.lensType)) {
      reasons.push(`Coating ${coating.name} is not compatible with ${lensPackage.lensType}`);
    }
  }

  if (rx) {
    for (const [label, eye] of [
      ["OD", rx.od],
      ["OS", rx.os],
    ] as const) {
      const sph = eye.sph ?? 0;
      const cyl = eye.cyl ?? 0;
      if (sph < lensPackage.minSph || sph > lensPackage.maxSph) {
        reasons.push(`${label} SPH (${sph}) is outside lens package range [${lensPackage.minSph}, ${lensPackage.maxSph}]`);
      }
      if (Math.abs(cyl) > lensPackage.maxCyl) {
        reasons.push(`${label} CYL (${cyl}) exceeds lens package max CYL (${lensPackage.maxCyl})`);
      }
      if (
        Math.abs(sph) + Math.abs(cyl) >= 4 &&
        lensPackage.refractiveIndex < 1.6 &&
        (frame.rimType === "rimless" || frame.rimType === "semi_rimless")
      ) {
        reasons.push(
          `High power (${label}) requires refractive index >= 1.60 for ${frame.rimType} frames`
        );
      }
    }
  }

  return { compatible: reasons.length === 0, reasons };
}
