import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveTenantBySlugOrDefault } from "@/lib/tenant";
import { listFrames } from "@/db/repositories/catalog.repo";

const QuerySchema = z.object({
  tenant: z.string().optional(),
  shape: z.string().optional(),
  material: z.string().optional(),
  rimType: z.enum(["full_rim", "semi_rimless", "rimless"]).optional(),
  gender: z.string().optional(),
  faceShape: z.string().optional(),
  priceMin: z.coerce.number().int().nonnegative().optional(),
  priceMax: z.coerce.number().int().nonnegative().optional(),
  inStockOnly: z.coerce.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const rawParams = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = QuerySchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_QUERY", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const tenant = await resolveTenantBySlugOrDefault(parsed.data.tenant);
  const items = await listFrames({
    tenantId: tenant.id,
    ...parsed.data,
  });

  return NextResponse.json({
    items,
    total: items.length,
    currency: tenant.commerceConfig.currency,
  });
}
