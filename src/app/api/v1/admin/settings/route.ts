import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { tenants } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { assertRole } from "@/lib/rbac";

const UpdateTenantSettingsSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  themeConfig: z
    .object({
      brandPrimary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      brandAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    })
    .optional(),
  commerceConfig: z
    .object({
      currency: z.enum(["IDR", "USD", "SGD"]),
      taxRate: z.number().min(0).max(0.3),
      taxInclusive: z.boolean(),
      rxExpiryMonths: z.number().int().min(6).max(36),
      defaultLocale: z.enum(["id", "en"]),
      bankAccounts: z
        .array(
          z.object({
            bank: z.string().min(2),
            accountNumber: z.string().min(4),
            accountName: z.string().min(2),
          })
        )
        .optional(),
    })
    .optional(),
});

export async function GET(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, actor!.tenantId))
    .limit(1);

  if (!tenant) {
    return NextResponse.json({ error: "TENANT_NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ tenant });
}

export async function PATCH(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const body = await req.json().catch(() => null);
  const parsed = UpdateTenantSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.name) updates.name = parsed.data.name;
  if (parsed.data.themeConfig) updates.themeConfig = parsed.data.themeConfig;
  if (parsed.data.commerceConfig) updates.commerceConfig = parsed.data.commerceConfig;

  const [updated] = await db
    .update(tenants)
    .set(updates)
    .where(eq(tenants.id, actor!.tenantId))
    .returning();

  revalidatePath("/");
  return NextResponse.json({ tenant: updated });
}
