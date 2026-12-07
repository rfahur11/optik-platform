import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, auditLogs } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { assertRole } from "@/lib/rbac";
import { RxVerifyInputSchema } from "@/schemas";
import { assertRxTransition } from "@/core/state-machines/rx-review-fsm";

// TECH-LOCK: Next.js 15/16+ Async Route Params | Verified: 2026-12-06 | Ref: nextjs.org/docs/app/building-your-application/upgrading/version-15
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["optometrist", "tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = RxVerifyInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [item] = await db
    .select({
      id: orderItems.id,
      rxVerificationStatus: orderItems.rxVerificationStatus,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(and(eq(orderItems.id, id), eq(orders.tenantId, actor!.tenantId)))
    .limit(1);

  if (!item) {
    return NextResponse.json({ error: "ORDER_ITEM_NOT_FOUND" }, { status: 404 });
  }

  try {
    assertRxTransition(item.rxVerificationStatus, parsed.data.decision);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ILLEGAL_TRANSITION" },
      { status: 422 }
    );
  }

  await db
    .update(orderItems)
    .set({ rxVerificationStatus: parsed.data.decision })
    .where(eq(orderItems.id, item.id));

  await db.insert(auditLogs).values({
    tenantId: actor!.tenantId,
    actorUserId: actor!.userId,
    action: `rx_${parsed.data.decision}`,
    entityType: "order_item",
    entityId: item.id,
    metadata: { notes: parsed.data.notes ?? null },
  });

  revalidatePath("/admin/rx-queue");
  return NextResponse.json({ updated: true, status: parsed.data.decision });
}
