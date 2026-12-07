import {
  pgTable,
  uuid,
  text,
  boolean,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { userRoleEnum } from "./enums";

export const tenants = pgTable("tenants", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  customDomain: text("custom_domain").unique(),
  name: text("name").notNull(),
  themeConfig: jsonb("theme_config").$type<Record<string, string>>().notNull().default({}),
  commerceConfig: jsonb("commerce_config")
    .$type<{
      currency: string;
      taxRate: number;
      taxInclusive: boolean;
      rxExpiryMonths: number;
      defaultLocale: "id" | "en";
      bankAccounts?: Array<{ bank: string; accountNumber: string; accountName: string }>;
    }>()
    .notNull(),
  paymentProvider: text("payment_provider").notNull().default("manual"),
  shippingProvider: text("shipping_provider").notNull().default("pickup_only"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const branches = pgTable(
  "branches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    address: jsonb("address").$type<Record<string, string>>().notNull().default({}),
    isFulfillmentHub: boolean("is_fulfillment_hub").notNull().default(false),
    supportsPickup: boolean("supports_pickup").notNull().default(true),
    supportsEyeExam: boolean("supports_eye_exam").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("branches_tenant_code_idx").on(t.tenantId, t.code)]
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    username: text("username"),
    name: text("name").notNull(),
    phone: text("phone"),
    role: userRoleEnum("role").notNull().default("customer"),
    assignedBranchId: uuid("assigned_branch_id").references(() => branches.id, {
      onDelete: "set null",
    }),
    emailVerified: boolean("email_verified").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("users_tenant_email_idx").on(t.tenantId, t.email),
    uniqueIndex("users_tenant_username_idx").on(t.tenantId, t.username),
    index("users_tenant_role_idx").on(t.tenantId, t.role),
  ]
);
