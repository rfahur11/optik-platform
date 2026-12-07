import type { PrescriptionInput } from "@/schemas";

export interface RxValidationResult {
  valid: boolean;
  errors: string[];
}

function isQuarterStep(val: number): boolean {
  return Math.round(val * 100) % 25 === 0;
}

function isHalfStep(val: number): boolean {
  return Math.round(val * 10) % 5 === 0;
}

function validateEye(
  eyeName: "OD" | "OS",
  eye: PrescriptionInput["od"],
  errors: string[]
): void {
  if (eye.sph !== null && eye.sph !== undefined) {
    if (eye.sph < -20 || eye.sph > 20 || !isQuarterStep(eye.sph)) {
      errors.push(`${eyeName} SPH must be between -20.00 and +20.00 in 0.25 steps`);
    }
  }
  if (eye.cyl !== null && eye.cyl !== undefined) {
    if (eye.cyl < -8 || eye.cyl > 8 || !isQuarterStep(eye.cyl)) {
      errors.push(`${eyeName} CYL must be between -8.00 and +8.00 in 0.25 steps`);
    }
  }

  const hasCyl = eye.cyl !== null && eye.cyl !== undefined && eye.cyl !== 0;
  if (hasCyl) {
    if (eye.axis === null || eye.axis === undefined || !Number.isInteger(eye.axis) || eye.axis < 1 || eye.axis > 180) {
      errors.push(`${eyeName} AXIS (1-180) is required when CYL is non-zero`);
    }
  } else if (eye.axis !== null && eye.axis !== undefined) {
    errors.push(`${eyeName} AXIS must be omitted when CYL is 0 or empty`);
  }

  if (eye.add !== null && eye.add !== undefined) {
    if (eye.add < 0.75 || eye.add > 3.5 || !isQuarterStep(eye.add)) {
      errors.push(`${eyeName} ADD must be between +0.75 and +3.50 in 0.25 steps`);
    }
  }
}

export function validatePrescription(
  rx: PrescriptionInput,
  now: Date = new Date()
): RxValidationResult {
  const errors: string[] = [];

  validateEye("OD", rx.od, errors);
  validateEye("OS", rx.os, errors);

  if (rx.pdType === "single") {
    if (
      rx.singlePd === null ||
      rx.singlePd === undefined ||
      rx.singlePd < 48 ||
      rx.singlePd > 80 ||
      !isHalfStep(rx.singlePd)
    ) {
      errors.push("Single PD must be between 48.0 and 80.0 mm in 0.5 steps");
    }
  } else {
    if (
      rx.odPd === null ||
      rx.odPd === undefined ||
      rx.odPd < 24 ||
      rx.odPd > 40 ||
      !isHalfStep(rx.odPd)
    ) {
      errors.push("OD PD must be between 24.0 and 40.0 mm in 0.5 steps");
    }
    if (
      rx.osPd === null ||
      rx.osPd === undefined ||
      rx.osPd < 24 ||
      rx.osPd > 40 ||
      !isHalfStep(rx.osPd)
    ) {
      errors.push("OS PD must be between 24.0 and 40.0 mm in 0.5 steps");
    }
  }

  if (rx.expiresAt) {
    const expiry = new Date(rx.expiresAt);
    const today = new Date(now.toISOString().slice(0, 10));
    if (expiry < today) {
      errors.push("Prescription has expired");
    }
  }

  return { valid: errors.length === 0, errors };
}
