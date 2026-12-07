import { NextRequest, NextResponse } from "next/server";
import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderItems, payments, labJobs } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { isStaffRole } from "@/lib/rbac";
import { TRACKER_COOKIE_NAME, verifyTrackerToken } from "@/lib/tracker-token";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: orderIdentifier } = await params;
  const actor = await getActorContext(req.headers);
  const trackerCookie = req.cookies.get(TRACKER_COOKIE_NAME)?.value;
  const trackerClaims = verifyTrackerToken(trackerCookie, orderIdentifier);

  if (!actor && !trackerClaims) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const tenantId = actor?.tenantId ?? trackerClaims!.tenantId;
  const isUuid = UUID_REGEX.test(orderIdentifier);

  const [order] = await db
    .select()
    .from(orders)
    .where(
      and(
        eq(orders.tenantId, tenantId),
        isUuid
          ? or(eq(orders.id, orderIdentifier), eq(orders.orderNumber, orderIdentifier))
          : eq(orders.orderNumber, orderIdentifier)
      )
    )
    .limit(1);

  if (!order) {
    return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
  }

  const isOwner = actor && order.userId === actor.userId;
  const isStaff = actor && isStaffRole(actor.role);
  const isVerifiedTracker =
    trackerClaims &&
    trackerClaims.tenantId === order.tenantId &&
    trackerClaims.orderNumber.toUpperCase() === order.orderNumber.toUpperCase();

  if (!isOwner && !isStaff && !isVerifiedTracker) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const [items, paymentRows, jobs] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db.select().from(payments).where(eq(payments.orderId, order.id)),
    db.select().from(labJobs).where(eq(labJobs.orderId, order.id)),
  ]);

  return NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      fulfillmentMethod: order.fulfillmentMethod,
      subtotalMinor: order.subtotalMinor,
      taxMinor: order.taxMinor,
      shippingMinor: order.shippingMinor,
      totalMinor: order.totalMinor,
      currency: order.currency,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    },
    items,
    payment: paymentRows[0] ?? null,
    labJobs: jobs,
  });
}
