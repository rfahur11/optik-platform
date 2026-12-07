import {
  pgTable,
  uuid,
  text,
  boolean,
  bigint,
  smallint,
  integer,
  numeric,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants, branches } from "./core";
import { lensTypeEnum, productCategoryEnum, rimTypeEnum } from "./enums";

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    category: productCategoryEnum("category").notNull(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    description: text("description").notNull().default(""),
    basePriceMinor: bigint("base_price_minor", { mode: "number" }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("products_tenant_slug_idx").on(t.tenantId, t.slug),
    index("products_tenant_cat_active_idx").on(t.tenantId, t.category, t.isActive),
  ]
);

export const frameSpecs = pgTable(
  "frame_specs",
  {
    productId: uuid("product_id")
      .primaryKey()
      .references(() => products.id, { onDelete: "cascade" }),
    material: text("material").notNull(),
    shape: text("shape").notNull(),
    rimType: rimTypeEnum("rim_type").notNull(),
    gender: text("gender").notNull().default("unisex"),
    faceShapes: text("face_shapes").array().notNull().default(sql`'{}'::text[]`),
    lensWidthMm: smallint("lens_width_mm").notNull(),
    bridgeWidthMm: smallint("bridge_width_mm").notNull(),
    templeLengthMm: smallint("temple_length_mm").notNull(),
    lensHeightMm: smallint("lens_height_mm").notNull(),
    totalWidthMm: smallint("total_width_mm").notNull(),
    rxCapable: boolean("rx_capable").notNull().default(true),
  },
  (t) => [
    index("frame_specs_filter_idx").on(t.material, t.gender, t.rimType),
  ]
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull(),
    colorName: text("color_name").notNull(),
    colorHex: text("color_hex").notNull(),
    priceDeltaMinor: bigint("price_delta_minor", { mode: "number" }).notNull().default(0),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [
    index("variants_product_idx").on(t.productId),
    index("variants_sku_idx").on(t.sku),
  ]
);

export const branchInventory = pgTable(
  "branch_inventory",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    qtyOnHand: integer("qty_on_hand").notNull().default(0),
    qtyReserved: integer("qty_reserved").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("branch_inventory_branch_variant_idx").on(t.branchId, t.variantId)]
);

export const lensPackages = pgTable("lens_packages", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  lensType: lensTypeEnum("lens_type").notNull(),
  refractiveIndex: numeric("refractive_index", { precision: 3, scale: 2 }).notNull(),
  priceMinor: bigint("price_minor", { mode: "number" }).notNull(),
  minSph: numeric("min_sph", { precision: 4, scale: 2 }).notNull(),
  maxSph: numeric("max_sph", { precision: 4, scale: 2 }).notNull(),
  maxCyl: numeric("max_cyl", { precision: 4, scale: 2 }).notNull(),
  minFrameHeightMm: smallint("min_frame_height_mm").notNull().default(24),
  allowedRimTypes: text("allowed_rim_types").array().notNull().default(sql`'{"full_rim","semi_rimless","rimless"}'::text[]`),
  isActive: boolean("is_active").notNull().default(true),
});

export const lensCoatings = pgTable("lens_coatings", {
  id: uuid("id").defaultRandom().primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  name: text("name").notNull(),
  priceMinor: bigint("price_minor", { mode: "number" }).notNull(),
  compatibleLensTypes: text("compatible_lens_types").array().notNull().default(sql`'{}'::text[]`),
  isActive: boolean("is_active").notNull().default(true),
});

export const contactLensSpecs = pgTable("contact_lens_specs", {
  productId: uuid("product_id")
    .primaryKey()
    .references(() => products.id, { onDelete: "cascade" }),
  wearSchedule: text("wear_schedule").notNull(),
  lensDesign: text("lens_design").notNull(),
  packSize: smallint("pack_size").notNull(),
  availableBc: numeric("available_bc", { precision: 3, scale: 1 }).array().notNull(),
  availableDia: numeric("available_dia", { precision: 3, scale: 1 }).array().notNull(),
  sphRange: jsonb("sph_range").$type<{ min: number; max: number; step: number }>().notNull(),
});
