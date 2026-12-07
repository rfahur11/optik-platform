import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { ValidateConfigurationSchema } from "@/schemas";
import { db } from "@/db";
import {
  products,
  frameSpecs,
  productVariants,
  lensPackages,
  lensCoatings,
} from "@/db/schema";
import { validatePrescription } from "@/core/optical/rx-validator";
import { checkOpticalCompatibility } from "@/core/optical/compatibility";
import { calculateOpticalItemPrice } from "@/core/optical/pricing";
import { resolveTenantBySlugOrDefault } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = ValidateConfigurationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const tenant = await resolveTenantBySlugOrDefault();
  const { productId, variantId, lensPackageId, coatingIds, rx } = parsed.data;

  const [frame] = await db
    .select({
      basePriceMinor: products.basePriceMinor,
      rimType: frameSpecs.rimType,
      lensHeightMm: frameSpecs.lensHeightMm,
      rxCapable: frameSpecs.rxCapable,
    })
    .from(products)
    .innerJoin(frameSpecs, eq(products.id, frameSpecs.productId))
    .where(and(eq(products.id, productId), eq(products.tenantId, tenant.id)))
    .limit(1);

  if (!frame) {
    return NextResponse.json({ error: "FRAME_NOT_FOUND" }, { status: 404 });
  }

  const [variant] = await db
    .select({ priceDeltaMinor: productVariants.priceDeltaMinor })
    .from(productVariants)
    .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId)))
    .limit(1);

  if (!variant) {
    return NextResponse.json({ error: "VARIANT_NOT_FOUND" }, { status: 404 });
  }

  if (rx) {
    const rxRes = validatePrescription(rx);
    if (!rxRes.valid) {
      return NextResponse.json({ valid: false, errors: rxRes.errors }, { status: 422 });
    }
  }

  const [lensPkg] = lensPackageId
    ? await db
        .select()
        .from(lensPackages)
        .where(and(eq(lensPackages.id, lensPackageId), eq(lensPackages.tenantId, tenant.id)))
        .limit(1)
    : [undefined];

  const coatings =
    coatingIds.length > 0
      ? await db
          .select()
          .from(lensCoatings)
          .where(and(inArray(lensCoatings.id, coatingIds), eq(lensCoatings.tenantId, tenant.id)))
      : [];

  const compat = checkOpticalCompatibility({
    frame,
    lensPackage: lensPkg
      ? {
          lensType: lensPkg.lensType,
          refractiveIndex: Number(lensPkg.refractiveIndex),
          minSph: Number(lensPkg.minSph),
          maxSph: Number(lensPkg.maxSph),
          maxCyl: Number(lensPkg.maxCyl),
          minFrameHeightMm: lensPkg.minFrameHeightMm,
          allowedRimTypes: lensPkg.allowedRimTypes,
        }
      : null,
    coatings,
    rx,
  });

  if (!compat.compatible) {
    return NextResponse.json({ valid: false, errors: compat.reasons }, { status: 422 });
  }

  const pricing = calculateOpticalItemPrice({
    baseFramePriceMinor: frame.basePriceMinor,
    variantDeltaMinor: variant.priceDeltaMinor,
    lensPackagePriceMinor: lensPkg?.priceMinor ?? 0,
    coatingPricesMinor: coatings.map((c) => c.priceMinor),
    qty: 1,
    taxRate: tenant.commerceConfig.taxRate,
    taxInclusive: tenant.commerceConfig.taxInclusive,
  });

  return NextResponse.json({ valid: true, errors: [], pricing });
}
