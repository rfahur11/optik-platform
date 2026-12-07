export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "awaiting_rx"
  | "in_lab"
  | "qc_passed"
  | "ready_for_pickup"
  | "shipped"
  | "completed"
  | "cancelled"
  | "refunded";

export type PaymentStatus = "unpaid" | "pending_verification" | "paid" | "failed" | "refunded";
export type RxStatus = "not_required" | "pending_review" | "needs_clarification" | "approved" | "rejected";

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["paid", "awaiting_rx", "cancelled"],
  paid: ["awaiting_rx", "in_lab", "ready_for_pickup", "shipped", "refunded"],
  awaiting_rx: ["in_lab", "cancelled", "refunded"],
  in_lab: ["qc_passed", "cancelled"],
  qc_passed: ["ready_for_pickup", "shipped"],
  ready_for_pickup: ["completed"],
  shipped: ["completed"],
  completed: ["refunded"],
  cancelled: [],
  refunded: [],
};

export function assertOrderTransition(
  from: OrderStatus,
  to: OrderStatus,
  context: { paymentStatus: PaymentStatus; rxStatuses: RxStatus[] }
): void {
  if (!ALLOWED_ORDER_TRANSITIONS[from].includes(to)) {
    throw new Error(`Illegal order transition: ${from} -> ${to}`);
  }

  if (to === "in_lab") {
    if (context.paymentStatus !== "paid") {
      throw new Error("Cannot enter lab before payment is confirmed paid");
    }
    const allRxCleared = context.rxStatuses.every(
      (s) => s === "approved" || s === "not_required"
    );
    if (!allRxCleared) {
      throw new Error("Cannot enter lab until all prescriptions are approved");
    }
  }
}
