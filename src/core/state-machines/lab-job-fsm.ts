import type { PaymentStatus, RxStatus } from "./order-fsm";

export type LabJobStage =
  | "queued"
  | "lab_edging"
  | "qc_passed"
  | "ready_for_pickup_or_shipped"
  | "completed"
  | "on_hold";

const ALLOWED_LAB_JOB_TRANSITIONS: Record<LabJobStage, LabJobStage[]> = {
  queued: ["lab_edging", "on_hold"],
  on_hold: ["queued", "lab_edging"],
  lab_edging: ["qc_passed", "on_hold"],
  qc_passed: ["ready_for_pickup_or_shipped", "lab_edging"],
  ready_for_pickup_or_shipped: ["completed"],
  completed: [],
};

export interface LabTransitionContext {
  paymentStatus: PaymentStatus;
  rxStatus: RxStatus;
  qcChecklist?: {
    powerVerified?: boolean;
    pdVerified?: boolean;
    cosmeticClean?: boolean;
  };
}

export function assertLabJobTransition(
  from: LabJobStage,
  to: LabJobStage,
  context: LabTransitionContext
): void {
  if (!ALLOWED_LAB_JOB_TRANSITIONS[from].includes(to)) {
    throw new Error(`Illegal lab job transition: ${from} -> ${to}`);
  }

  if (to === "lab_edging") {
    if (context.paymentStatus !== "paid") {
      throw new Error("Cannot begin lens edging before order payment is confirmed paid");
    }
    if (context.rxStatus !== "approved" && context.rxStatus !== "not_required") {
      throw new Error("Cannot begin lens edging until prescription is verified by an optometrist");
    }
  }

  if (to === "ready_for_pickup_or_shipped") {
    const qc = context.qcChecklist;
    if (!qc?.powerVerified || !qc?.pdVerified || !qc?.cosmeticClean) {
      throw new Error("All QC checks (power, PD, cosmetic) must pass before release");
    }
  }
}
