import { describe, it, expect } from "vitest";
import { assertLabJobTransition } from "@/core/state-machines/lab-job-fsm";
import { detectDeltaCategory } from "@/hooks/useServerlessLiveSync";
import type { SyncPulsePayload } from "@/services/sync";

describe("LabJob FSM & Smart Delta-Sync", () => {
  it("blocks lab_edging when payment is not paid or Rx is unverified", () => {
    expect(() =>
      assertLabJobTransition("queued", "lab_edging", {
        paymentStatus: "unpaid",
        rxStatus: "approved",
      })
    ).toThrow(/payment/i);

    expect(() =>
      assertLabJobTransition("queued", "lab_edging", {
        paymentStatus: "paid",
        rxStatus: "pending_review",
      })
    ).toThrow(/prescription/i);
  });

  it("blocks release until all QC checks pass", () => {
    expect(() =>
      assertLabJobTransition("qc_passed", "ready_for_pickup_or_shipped", {
        paymentStatus: "paid",
        rxStatus: "approved",
        qcChecklist: { powerVerified: true, pdVerified: false, cosmeticClean: true },
      })
    ).toThrow(/QC checks/i);

    expect(() =>
      assertLabJobTransition("qc_passed", "ready_for_pickup_or_shipped", {
        paymentStatus: "paid",
        rxStatus: "approved",
        qcChecklist: { powerVerified: true, pdVerified: true, cosmeticClean: true },
      })
    ).not.toThrow();
  });

  it("detects compact pulse deltas in Indonesian and English without false positives", () => {
    const base: SyncPulsePayload = {
      o: [100, 2],
      r: [100, 1],
      l: [100, 1],
      i: [100, 8],
      t: 100,
    };

    expect(detectDeltaCategory(base, base, "id")).toBeNull();
    expect(detectDeltaCategory({ ...base, o: [105, 3] }, base, "id")).toBe(
      "Pesanan kacamata baru masuk"
    );
    expect(detectDeltaCategory({ ...base, l: [110, 1] }, base, "en")).toBe(
      "Optical lab stage updated"
    );
  });
});
