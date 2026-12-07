import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  products,
  frameSpecs,
  productVariants,
  branchInventory,
  lensPackages,
  lensCoatings,
} from "@/db/schema";

export interface FrameFilterParams {
  tenantId: string;
  shape?: string;
  material?: string;
  rimType?: "full_rim" | "semi_rimless" | "rimless";
  gender?: string;
  faceShape?: string;
  priceMin?: number;
  priceMax?: number;
  inStockOnly?: boolean;
}

export async function listFrames(filters: FrameFilterParams) {
  const conditions = [
    eq(products.tenantId, filters.tenantId),
    eq(products.category, "eyeglasses"),
    eq(products.isActive, true),
  ];

  if (filters.shape) conditions.push(eq(frameSpecs.shape, filters.shape));
  if (filters.material) conditions.push(eq(frameSpecs.material, filters.material));
  if (filters.rimType) conditions.push(eq(frameSpecs.rimType, filters.rimType));
  if (filters.gender) conditions.push(eq(frameSpecs.gender, filters.gender));
  if (filters.faceShape) {
    conditions.push(sql`${filters.faceShape} = ANY(${frameSpecs.faceShapes})`);
  }
  if (filters.priceMin !== undefined) {
    conditions.push(gte(products.basePriceMinor, filters.priceMin));
  }
  if (filters.priceMax !== undefined) {
    conditions.push(lte(products.basePriceMinor, filters.priceMax));
  }

  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      brand: products.brand,
      basePriceMinor: products.basePriceMinor,
      material: frameSpecs.material,
      shape: frameSpecs.shape,
      rimType: frameSpecs.rimType,
      gender: frameSpecs.gender,
      lensWidthMm: frameSpecs.lensWidthMm,
      bridgeWidthMm: frameSpecs.bridgeWidthMm,
      templeLengthMm: frameSpecs.templeLengthMm,
      totalWidthMm: frameSpecs.totalWidthMm,
    })
    .from(products)
    .innerJoin(frameSpecs, eq(products.id, frameSpecs.productId))
    .where(and(...conditions));

  const enriched = await Promise.all(
    rows.map(async (frame) => {
      const variants = await db
        .select({
          id: productVariants.id,
          colorName: productVariants.colorName,
          colorHex: productVariants.colorHex,
          images: productVariants.images,
          availableQty: sql<number>`coalesce(sum(${branchInventory.qtyOnHand} - ${branchInventory.qtyReserved}), 0)::int`,
        })
        .from(productVariants)
        .leftJoin(branchInventory, eq(productVariants.id, branchInventory.variantId))
        .where(and(eq(productVariants.productId, frame.id), eq(productVariants.isActive, true)))
        .groupBy(productVariants.id);

      const totalAvailable = variants.reduce((sum, v) => sum + v.availableQty, 0);
      return { ...frame, variants, totalAvailable };
    })
  );

  if (filters.inStockOnly) {
    return enriched.filter((item) => item.totalAvailable > 0);
  }
  return enriched;
}
