import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { labJobs, orders, orderItems } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { assertRole } from "@/lib/rbac";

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
      id: labJobs.id,
      jobCode: labJobs.jobCode,
      stage: labJobs.stage,
      lensBatchLot: labJobs.lensBatchLot,
      qcChecklist: labJobs.qcChecklist,
      trackingNumber: labJobs.trackingNumber,
      updatedAt: labJobs.updatedAt,
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      orderStatus: orders.status,
      paymentStatus: orders.paymentStatus,
      fulfillmentMethod: orders.fulfillmentMethod,
      rxVerificationStatus: orderItems.rxVerificationStatus,
      frameSnapshot: orderItems.frameSnapshot,
    })
    .from(labJobs)
    .innerJoin(orders, eq(labJobs.orderId, orders.id))
    .innerJoin(orderItems, eq(labJobs.orderItemId, orderItems.id))
    .where(eq(labJobs.tenantId, actor!.tenantId))
    .orderBy(desc(labJobs.updatedAt));

  return NextResponse.json({ items: rows });
}
