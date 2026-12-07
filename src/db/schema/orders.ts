import {
  pgTable,
  uuid,
  text,
  bigint,
  integer,
  smallint,
  numeric,
  date,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { tenants, branches, users } from "./core";
import { productVariants, lensPackages } from "./catalog";
import {
  appointmentStatusEnum,
  fulfillmentMethodEnum,
  orderStatusEnum,
  paymentStatusEnum,
  rxVerificationStatusEnum,
} from "./enums";

export const prescriptions = pgTable(
  "prescriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    rxCategory: text("rx_category").notNull().default("eyeglasses"),
    pdType: text("pd_type").notNull().default("single"),
    singlePd: numeric("single_pd", { precision: 4, scale: 1 }),
    odSph: numeric("od_sph", { precision: 4, scale: 2 }),
    odCyl: numeric("od_cyl", { precision: 4, scale: 2 }),
    odAxis: smallint("od_axis"),
    odAdd: numeric("od_add", { precision: 4, scale: 2 }),
    odPd: numeric("od_pd", { precision: 4, scale: 1 }),
    osSph: numeric("os_sph", { precision: 4, scale: 2 }),
    osCyl: numeric("os_cyl", { precision: 4, scale: 2 }),
    osAxis: smallint("os_axis"),
    osAdd: numeric("os_add", { precision: 4, scale: 2 }),
    osPd: numeric("os_pd", { precision: 4, scale: 1 }),
    documentKey: text("document_key"),
    issuedAt: date("issued_at"),
    expiresAt: date("expires_at"),
    verificationStatus: rxVerificationStatusEnum("verification_status")
      .notNull()
      .default("pending_review"),
    verifiedBy: uuid("verified_by").references(() => users.id, { onDelete: "set null" }),
    verificationNotes: text("verification_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("prescriptions_tenant_user_status_idx").on(t.tenantId, t.userId, t.verificationStatus)]
);

export const carts = pgTable("carts", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  guestToken: text("guest_token"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const cartItems = pgTable("cart_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  cartId: uuid("cart_id")
    .notNull()
    .references(() => carts.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "cascade" }),
  qty: integer("qty").notNull().default(1),
  lensPackageId: uuid("lens_package_id").references(() => lensPackages.id, {
    onDelete: "set null",
  }),
  coatingIds: uuid("coating_ids").array().notNull().default([]),
  prescriptionId: uuid("prescription_id").references(() => prescriptions.id, {
    onDelete: "set null",
  }),
  inlineRx: jsonb("inline_rx").$type<Record<string, unknown>>(),
  contactLensConfig: jsonb("contact_lens_config").$type<Record<string, unknown>>(),
});

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    orderNumber: text("order_number").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    fulfillmentBranchId: uuid("fulfillment_branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    fulfillmentMethod: fulfillmentMethodEnum("fulfillment_method").notNull().default("delivery"),
    status: orderStatusEnum("status").notNull().default("pending_payment"),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
    subtotalMinor: bigint("subtotal_minor", { mode: "number" }).notNull(),
    taxMinor: bigint("tax_minor", { mode: "number" }).notNull().default(0),
    shippingMinor: bigint("shipping_minor", { mode: "number" }).notNull().default(0),
    discountMinor: bigint("discount_minor", { mode: "number" }).notNull().default(0),
    totalMinor: bigint("total_minor", { mode: "number" }).notNull(),
    currency: text("currency").notNull().default("IDR"),
    shippingAddress: jsonb("shipping_address").$type<Record<string, string>>(),
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("orders_tenant_order_num_idx").on(t.tenantId, t.orderNumber),
    uniqueIndex("orders_tenant_idempotency_idx").on(t.tenantId, t.idempotencyKey),
    index("orders_tenant_user_created_idx").on(t.tenantId, t.userId, t.createdAt),
    index("orders_tenant_status_idx").on(t.tenantId, t.status),
  ]
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "restrict" }),
  prescriptionId: uuid("prescription_id").references(() => prescriptions.id, {
    onDelete: "set null",
  }),
  rxVerificationStatus: rxVerificationStatusEnum("rx_verification_status")
    .notNull()
    .default("not_required"),
  qty: integer("qty").notNull(),
  unitPriceMinor: bigint("unit_price_minor", { mode: "number" }).notNull(),
  lineTotalMinor: bigint("line_total_minor", { mode: "number" }).notNull(),
  frameSnapshot: jsonb("frame_snapshot").$type<Record<string, unknown>>().notNull(),
  lensSnapshot: jsonb("lens_snapshot").$type<Record<string, unknown>>(),
  coatingsSnapshot: jsonb("coatings_snapshot").$type<Array<Record<string, unknown>>>(),
  rxSnapshot: jsonb("rx_snapshot").$type<Record<string, unknown>>(),
});

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull().default("manual_transfer"),
  providerTxId: text("provider_tx_id").unique(),
  amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
  status: paymentStatusEnum("status").notNull().default("unpaid"),
  proofFileKey: text("proof_file_key"),
  rawWebhookPayload: jsonb("raw_webhook_payload").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const orderStatusEvents = pgTable("order_status_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    optometristId: uuid("optometrist_id").references(() => users.id, { onDelete: "set null" }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    durationMin: smallint("duration_min").notNull().default(30),
    type: text("type").notNull().default("eye_exam"),
    status: appointmentStatusEnum("status").notNull().default("scheduled"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("appointments_branch_scheduled_idx").on(t.branchId, t.scheduledAt)]
);
