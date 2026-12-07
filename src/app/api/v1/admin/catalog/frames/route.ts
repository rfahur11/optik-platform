import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  products,
  frameSpecs,
  productVariants,
  branchInventory,
  branches,
} from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { assertRole } from "@/lib/rbac";

const CreateFrameSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().min(1).max(80),
  basePriceMinor: z.number().int().min(10000),
  material: z.string().trim().min(2).max(40),
  shape: z.string().trim().min(2).max(40),
  rimType: z.enum(["full_rim", "semi_rimless", "rimless"]),
  gender: z.enum(["unisex", "men", "women", "kids"]).default("unisex"),
  lensWidthMm: z.number().int().min(35).max(65),
  bridgeWidthMm: z.number().int().min(12).max(26),
  templeLengthMm: z.number().int().min(115).max(160),
  lensHeightMm: z.number().int().min(20).max(55),
  sku: z.string().trim().min(2).max(60),
  colorName: z.string().trim().min(1).max(40),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#1C2420"),
  initialStock: z.number().int().min(0).max(10000).default(10),
});

export async function GET(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["branch_staff", "optometrist", "lab_staff", "tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      brand: products.brand,
      basePriceMinor: products.basePriceMinor,
      isActive: products.isActive,
      material: frameSpecs.material,
      shape: frameSpecs.shape,
      rimType: frameSpecs.rimType,
      lensWidthMm: frameSpecs.lensWidthMm,
      bridgeWidthMm: frameSpecs.bridgeWidthMm,
      templeLengthMm: frameSpecs.templeLengthMm,
      lensHeightMm: frameSpecs.lensHeightMm,
    })
    .from(products)
    .innerJoin(frameSpecs, eq(products.id, frameSpecs.productId))
    .where(eq(products.tenantId, actor!.tenantId))
    .orderBy(desc(products.createdAt));

  const productIds = rows.map((r) => r.id);
  const variants = productIds.length
    ? await db
        .select()
        .from(productVariants)
        .where(inArray(productVariants.productId, productIds))
    : [];

  const variantIds = variants.map((v) => v.id);
  const inventoryRows = variantIds.length
    ? await db
        .select({
          variantId: branchInventory.variantId,
          branchId: branchInventory.branchId,
          qtyOnHand: branchInventory.qtyOnHand,
          qtyReserved: branchInventory.qtyReserved,
        })
        .from(branchInventory)
        .where(
          and(
            eq(branchInventory.tenantId, actor!.tenantId),
            inArray(branchInventory.variantId, variantIds)
          )
        )
    : [];

  const items = rows.map((row) => {
    const prodVars = variants.filter((v) => v.productId === row.id);
    const inv = inventoryRows.filter((i) => prodVars.some((v) => v.id === i.variantId));
    return {
      ...row,
      variants: prodVars,
      totalOnHand: inv.reduce((sum, i) => sum + i.qtyOnHand, 0),
      totalReserved: inv.reduce((sum, i) => sum + i.qtyReserved, 0),
    };
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["branch_staff", "tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateFrameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  try {
    const created = await db.transaction(async (tx) => {
      const [prod] = await tx
        .insert(products)
        .values({
          tenantId: actor!.tenantId,
          category: "eyeglasses",
          slug: d.slug,
          name: d.name,
          brand: d.brand,
          basePriceMinor: d.basePriceMinor,
          isActive: true,
        })
        .returning();

      await tx.insert(frameSpecs).values({
        productId: prod.id,
        material: d.material,
        shape: d.shape,
        rimType: d.rimType,
        gender: d.gender,
        lensWidthMm: d.lensWidthMm,
        bridgeWidthMm: d.bridgeWidthMm,
        templeLengthMm: d.templeLengthMm,
        lensHeightMm: d.lensHeightMm,
        totalWidthMm: d.lensWidthMm * 2 + d.bridgeWidthMm + 10,
        rxCapable: true,
      });

      const [variant] = await tx
        .insert(productVariants)
        .values({
          productId: prod.id,
          sku: d.sku,
          colorName: d.colorName,
          colorHex: d.colorHex,
        })
        .returning();

      const tenantBranches = await tx
        .select()
        .from(branches)
        .where(eq(branches.tenantId, actor!.tenantId));

      for (const b of tenantBranches) {
        await tx.insert(branchInventory).values({
          tenantId: actor!.tenantId,
          branchId: b.id,
          variantId: variant.id,
          qtyOnHand: d.initialStock,
          qtyReserved: 0,
        });
      }

      return prod;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "CREATE_FRAME_FAILED";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
