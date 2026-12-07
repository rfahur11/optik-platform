import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "customer",
  "branch_staff",
  "optometrist",
  "lab_staff",
  "tenant_admin",
  "super_admin",
]);

export const productCategoryEnum = pgEnum("product_category", [
  "eyeglasses",
  "sunglasses",
  "contact_lens",
  "accessory",
]);

export const rimTypeEnum = pgEnum("rim_type", [
  "full_rim",
  "semi_rimless",
  "rimless",
]);

export const lensTypeEnum = pgEnum("lens_type", [
  "frame_only",
  "single_vision",
  "bifocal",
  "progressive",
  "reading",
]);

export const rxVerificationStatusEnum = pgEnum("rx_verification_status", [
  "not_required",
  "pending_review",
  "needs_clarification",
  "approved",
  "rejected",
]);

export const orderStatusEnum = pgEnum("order_status", [
  "pending_payment",
  "paid",
  "awaiting_rx",
  "in_lab",
  "qc_passed",
  "ready_for_pickup",
  "shipped",
  "completed",
  "cancelled",
  "refunded",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "unpaid",
  "pending_verification",
  "paid",
  "failed",
  "refunded",
]);

export const fulfillmentMethodEnum = pgEnum("fulfillment_method", [
  "delivery",
  "branch_pickup",
]);

export const appointmentStatusEnum = pgEnum("appointment_status", [
  "scheduled",
  "completed",
  "cancelled",
]);

export const labJobStageEnum = pgEnum("lab_job_stage", [
  "queued",
  "lab_edging",
  "qc_passed",
  "ready_for_pickup_or_shipped",
  "completed",
  "on_hold",
]);
