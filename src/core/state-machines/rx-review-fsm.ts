import type { RxStatus } from "./order-fsm";

const ALLOWED_RX_TRANSITIONS: Record<RxStatus, RxStatus[]> = {
  not_required: [],
  pending_review: ["approved", "needs_clarification", "rejected"],
  needs_clarification: ["pending_review", "approved", "rejected"],
  approved: [],
  rejected: [],
};

export function assertRxTransition(from: RxStatus, to: RxStatus): void {
  if (!ALLOWED_RX_TRANSITIONS[from].includes(to)) {
    throw new Error(`Illegal Rx verification transition: ${from} -> ${to}`);
  }
}
