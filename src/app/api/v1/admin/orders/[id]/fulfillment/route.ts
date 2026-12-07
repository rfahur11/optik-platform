import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  orders,
  orderItems,
  payments,
  orderStatusEvents,
  auditLogs,
  branchInventory,
} from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { assertRole } from "@/lib/rbac";
import { assertOrderTransition, type OrderStatus } from "@/core/state-machines/order-fsm";

const FulfillmentActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("confirm_payment") }),
  z.object({ action: z.literal("reject_payment"), note: z.string().max(300).optional() }),
  z.object({
    action: z.literal("advance_status"),
    targetStatus: z.enum([
      "awaiting_rx",
      "in_lab",
      "qc_passed",
      "ready_for_pickup",
      "shipped",
      "completed",
      "cancelled",
    ]),
    note: z.string().max(300).optional(),
  }),
]);

// TECH-LOCK: Next.js 15/16+ Async Route Params | Verified: 2026-12-06 | Ref: nextjs.org/docs/app/building-your-application/upgrading/version-15
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["branch_staff", "optometrist", "tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = FulfillmentActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const updatedStatus = await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(orders)
        .where(and(eq(orders.id, id), eq(orders.tenantId, actor!.tenantId)))
        .limit(1);

      if (!order) throw new Error("ORDER_NOT_FOUND");

      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      const rxStatuses = items.map((i) => i.rxVerificationStatus);

      if (parsed.data.action === "confirm_payment") {
        await tx
          .update(payments)
          .set({ status: "paid" })
          .where(eq(payments.orderId, order.id));

        const hasPendingRx = rxStatuses.some((s) => s !== "approved" && s !== "not_required");
        const nextStatus: OrderStatus = hasPendingRx ? "awaiting_rx" : "paid";

        await tx
          .update(orders)
          .set({ paymentStatus: "paid", status: nextStatus })
          .where(eq(orders.id, order.id));

        await tx.insert(auditLogs).values({
          tenantId: actor!.tenantId,
          actorUserId: actor!.userId,
          action: "payment_confirmed_manual",
          entityType: "order",
          entityId: order.id,
        });
        return nextStatus;
      }

      if (parsed.data.action === "reject_payment") {
        await tx.update(payments).set({ status: "failed" }).where(eq(payments.orderId, order.id));
        await tx.update(orders).set({ paymentStatus: "failed" }).where(eq(orders.id, order.id));
        return order.status;
      }

      const targetStatus = parsed.data.targetStatus;
      assertOrderTransition(order.status, targetStatus, {
        paymentStatus: order.paymentStatus,
        rxStatuses,
      });

      if (targetStatus === "cancelled") {
        for (const item of items) {
          const [inv] = await tx
            .select()
            .from(branchInventory)
            .where(
              and(
                eq(branchInventory.branchId, order.fulfillmentBranchId),
                eq(branchInventory.variantId, item.variantId)
              )
            )
            .for("update")
            .limit(1);
          if (inv) {
            await tx
              .update(branchInventory)
              .set({ qtyReserved: Math.max(0, inv.qtyReserved - item.qty) })
              .where(eq(branchInventory.id, inv.id));
          }
        }
      } else if (targetStatus === "shipped" || targetStatus === "ready_for_pickup") {
        for (const item of items) {
          const [inv] = await tx
            .select()
            .from(branchInventory)
            .where(
              and(
                eq(branchInventory.branchId, order.fulfillmentBranchId),
                eq(branchInventory.variantId, item.variantId)
              )
            )
            .for("update")
            .limit(1);
          if (inv) {
            await tx
              .update(branchInventory)
              .set({
                qtyOnHand: Math.max(0, inv.qtyOnHand - item.qty),
                qtyReserved: Math.max(0, inv.qtyReserved - item.qty),
              })
              .where(eq(branchInventory.id, inv.id));
          }
        }
      }

      await tx.update(orders).set({ status: targetStatus }).where(eq(orders.id, order.id));
      await tx.insert(orderStatusEvents).values({
        orderId: order.id,
        fromStatus: order.status,
        toStatus: targetStatus,
        actorUserId: actor!.userId,
        note: parsed.data.note ?? null,
      });

      return targetStatus;
    });

    revalidatePath("/admin/orders");
    return NextResponse.json({ status: updatedStatus });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "FULFILLMENT_ERROR";
    const status = msg === "ORDER_NOT_FOUND" ? 404 : 422;
    return NextResponse.json({ error: msg }, { status });
  }
}
