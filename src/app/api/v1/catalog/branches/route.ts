import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { branches } from "@/db/schema";
import { resolveTenantBySlugOrDefault } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  try {
    const tenant = await resolveTenantBySlugOrDefault(
      req.nextUrl.searchParams.get("tenant") ?? undefined
    );
    const branchRows = await db
      .select({
        id: branches.id,
        code: branches.code,
        name: branches.name,
        address: branches.address,
        supportsPickup: branches.supportsPickup,
        supportsEyeExam: branches.supportsEyeExam,
      })
      .from(branches)
      .where(eq(branches.tenantId, tenant.id));

    return NextResponse.json({
      branches: branchRows,
      bankAccounts: tenant.commerceConfig.bankAccounts ?? [],
      paymentProvider: tenant.paymentProvider,
      currency: tenant.commerceConfig.currency,
    });
  } catch (err) {
    console.error("[catalog/branches] Error:", err);
    return NextResponse.json({ error: "BRANCHES_LOAD_FAILED" }, { status: 500 });
  }
}
