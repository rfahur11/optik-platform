import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  products,
  frameSpecs,
  productVariants,
  lensPackages,
  lensCoatings,
} from "@/db/schema";
import { resolveTenantBySlugOrDefault } from "@/lib/tenant";
import { LensWizardClient } from "@/components/lens-wizard/LensWizardClient";

// TECH-LOCK: Next.js 15/16+ Async Page Params | Verified: 2026-12-06 | Ref: nextjs.org/docs/app/building-your-application/upgrading/version-15
export default async function FrameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tenant = await resolveTenantBySlugOrDefault();

  const [frame] = await db
    .select({
      id: products.id,
      name: products.name,
      brand: products.brand,
      basePriceMinor: products.basePriceMinor,
      lensWidthMm: frameSpecs.lensWidthMm,
      bridgeWidthMm: frameSpecs.bridgeWidthMm,
      templeLengthMm: frameSpecs.templeLengthMm,
      lensHeightMm: frameSpecs.lensHeightMm,
      rxCapable: frameSpecs.rxCapable,
    })
    .from(products)
    .innerJoin(frameSpecs, eq(products.id, frameSpecs.productId))
    .where(and(eq(products.tenantId, tenant.id), eq(products.slug, slug)))
    .limit(1);

  if (!frame) notFound();

  const variants = await db
    .select({
      id: productVariants.id,
      colorName: productVariants.colorName,
      colorHex: productVariants.colorHex,
      priceDeltaMinor: productVariants.priceDeltaMinor,
    })
    .from(productVariants)
    .where(and(eq(productVariants.productId, frame.id), eq(productVariants.isActive, true)));

  const pkgs = await db
    .select({
      id: lensPackages.id,
      name: lensPackages.name,
      lensType: lensPackages.lensType,
      refractiveIndex: lensPackages.refractiveIndex,
      priceMinor: lensPackages.priceMinor,
      minFrameHeightMm: lensPackages.minFrameHeightMm,
    })
    .from(lensPackages)
    .where(and(eq(lensPackages.tenantId, tenant.id), eq(lensPackages.isActive, true)));

  const coatings = await db
    .select({
      id: lensCoatings.id,
      name: lensCoatings.name,
      priceMinor: lensCoatings.priceMinor,
      compatibleLensTypes: lensCoatings.compatibleLensTypes,
    })
    .from(lensCoatings)
    .where(and(eq(lensCoatings.tenantId, tenant.id), eq(lensCoatings.isActive, true)));

  return (
    <LensWizardClient
      frame={frame}
      variants={variants}
      lensPackages={pkgs}
      coatings={coatings}
      currency={tenant.commerceConfig.currency}
    />
  );
}
