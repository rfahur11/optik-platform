import { describe, it, expect } from "vitest";
import { validatePrescription } from "@/core/optical/rx-validator";
import { checkOpticalCompatibility } from "@/core/optical/compatibility";
import { calculateOpticalItemPrice } from "@/core/optical/pricing";
import { assertOrderTransition } from "@/core/state-machines/order-fsm";
import { assertRxTransition } from "@/core/state-machines/rx-review-fsm";

describe("Optical Rx Validator", () => {
  it("accepts valid dual-eye prescription with single PD", () => {
    const res = validatePrescription({
      label: "Daily",
      rxCategory: "eyeglasses",
      pdType: "single",
      singlePd: 63.5,
      od: { sph: -2.25, cyl: -0.75, axis: 90, add: null },
      os: { sph: -1.5, cyl: 0, axis: null, add: null },
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it("rejects non-quarter diopter steps and missing AXIS when CYL != 0", () => {
    const res = validatePrescription({
      label: "Invalid",
      rxCategory: "eyeglasses",
      pdType: "single",
      singlePd: 62,
      od: { sph: -2.1, cyl: -0.5, axis: null },
      os: { sph: -1.0, cyl: 0, axis: 45 },
    });
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(3);
  });

  it("rejects expired prescription", () => {
    const res = validatePrescription(
      {
        label: "Expired",
        rxCategory: "eyeglasses",
        pdType: "single",
        singlePd: 62,
        od: { sph: -1.0, cyl: 0, axis: null },
        os: { sph: -1.0, cyl: 0, axis: null },
        expiresAt: "2025-01-01",
      },
      new Date("2026-12-06")
    );
    expect(res.valid).toBe(false);
    expect(res.errors).toContain("Prescription has expired");
  });
});

describe("Optical Compatibility Engine", () => {
  it("blocks progressive lens on shallow frame height", () => {
    const res = checkOpticalCompatibility({
      frame: { rimType: "full_rim", lensHeightMm: 26, rxCapable: true },
      lensPackage: {
        lensType: "progressive",
        refractiveIndex: 1.6,
        minSph: -8,
        maxSph: 6,
        maxCyl: 4,
        minFrameHeightMm: 30,
        allowedRimTypes: ["full_rim", "semi_rimless"],
      },
    });
    expect(res.compatible).toBe(false);
  });

  it("blocks low-index lens on rimless frame with high power", () => {
    const res = checkOpticalCompatibility({
      frame: { rimType: "rimless", lensHeightMm: 38, rxCapable: true },
      lensPackage: {
        lensType: "single_vision",
        refractiveIndex: 1.56,
        minSph: -6,
        maxSph: 4,
        maxCyl: 2,
        minFrameHeightMm: 24,
        allowedRimTypes: ["full_rim", "semi_rimless", "rimless"],
      },
      rx: {
        label: "High",
        rxCategory: "eyeglasses",
        pdType: "single",
        singlePd: 62,
        od: { sph: -4.5, cyl: 0, axis: null },
        os: { sph: -2.0, cyl: 0, axis: null },
      },
    });
    expect(res.compatible).toBe(false);
  });
});

describe("Pricing & State Machines", () => {
  it("calculates deterministic minor-unit pricing", () => {
    const price = calculateOpticalItemPrice({
      baseFramePriceMinor: 650000,
      variantDeltaMinor: 50000,
      lensPackagePriceMinor: 250000,
      coatingPricesMinor: [150000],
      qty: 2,
      taxRate: 0.11,
      taxInclusive: true,
    });
    expect(price.unitPriceMinor).toBe(1100000);
    expect(price.lineTotalMinor).toBe(2200000);
    expect(price.taxMinor).toBe(218018);
  });

  it("blocks in_lab until paid and all Rx approved", () => {
    expect(() =>
      assertOrderTransition("awaiting_rx", "in_lab", {
        paymentStatus: "paid",
        rxStatuses: ["pending_review"],
      })
    ).toThrow();

    expect(() =>
      assertOrderTransition("awaiting_rx", "in_lab", {
        paymentStatus: "paid",
        rxStatuses: ["approved"],
      })
    ).not.toThrow();

    expect(() => assertRxTransition("pending_review", "approved")).not.toThrow();
  });
});
