import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { assertRole } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["optometrist", "tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const items = await db
    .select({
      orderItemId: orderItems.id,
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      rxVerificationStatus: orderItems.rxVerificationStatus,
      rxSnapshot: orderItems.rxSnapshot,
      frameSnapshot: orderItems.frameSnapshot,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(
      and(
        eq(orders.tenantId, actor!.tenantId),
        inArray(orderItems.rxVerificationStatus, ["pending_review", "needs_clarification"])
      )
    );

  const fingerprint = items.map((i) => `${i.orderItemId}:${i.rxVerificationStatus}`).join("|");
  return NextResponse.json({ items, fingerprint });
}
