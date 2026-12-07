import {
  pgTable,
  uuid,
  text,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { tenants, branches, users } from "./core";
import { orders, orderItems } from "./orders";
import { labJobStageEnum } from "./enums";

export interface QcChecklist {
  powerVerified?: boolean;
  pdVerified?: boolean;
  cosmeticClean?: boolean;
  notes?: string;
}

export const labJobs = pgTable(
  "lab_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    orderItemId: uuid("order_item_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "restrict" }),
    jobCode: text("job_code").notNull(),
    stage: labJobStageEnum("stage").notNull().default("queued"),
    assignedLabStaffId: uuid("assigned_lab_staff_id").references(() => users.id, {
      onDelete: "set null",
    }),
    lensBatchLot: text("lens_batch_lot"),
    qcChecklist: jsonb("qc_checklist").$type<QcChecklist>().notNull().default({}),
    trackingNumber: text("tracking_number"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("lab_jobs_tenant_code_idx").on(t.tenantId, t.jobCode),
    uniqueIndex("lab_jobs_order_item_idx").on(t.orderItemId),
    index("lab_jobs_tenant_stage_idx").on(t.tenantId, t.stage),
  ]
);
