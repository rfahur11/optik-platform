import { NextRequest, NextResponse } from "next/server";
import { and, eq, asc } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "@/db";
import {
  carts,
  cartItems,
  branchInventory,
  products,
  productVariants,
  orders,
  orderItems,
  payments,
  orderStatusEvents,
  labJobs,
} from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { CheckoutInputSchema } from "@/schemas";
import { getPaymentProvider } from "@/services/payment/payment.adapter";

export async function POST(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const idempotencyKey = req.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey) {
    return NextResponse.json({ error: "IDEMPOTENCY_KEY_REQUIRED" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CheckoutInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.tenantId, actor.tenantId), eq(orders.idempotencyKey, idempotencyKey)))
      .limit(1);

    if (existing) {
      return { idempotent: true, order: existing };
    }

    const [cart] = await tx
      .select()
      .from(carts)
      .where(and(eq(carts.tenantId, actor.tenantId), eq(carts.userId, actor.userId)))
      .limit(1);

    if (!cart) {
      throw new Error("EMPTY_CART");
    }

    const items = await tx
      .select()
      .from(cartItems)
      .where(eq(cartItems.cartId, cart.id))
      .orderBy(asc(cartItems.variantId));

    if (items.length === 0) {
      throw new Error("EMPTY_CART");
    }

    let subtotalMinor = 0;
    const snapshots: Array<{
      item: (typeof items)[number];
      unitPriceMinor: number;
      lineTotalMinor: number;
      frameSnapshot: Record<string, unknown>;
    }> = [];

    for (const item of items) {
      const [inv] = await tx
        .select()
        .from(branchInventory)
        .where(
          and(
            eq(branchInventory.branchId, parsed.data.fulfillmentBranchId),
            eq(branchInventory.variantId, item.variantId)
          )
        )
        .for("update")
        .limit(1);

      if (!inv || inv.qtyOnHand - inv.qtyReserved < item.qty) {
        throw new Error(`INSUFFICIENT_STOCK:${item.variantId}`);
      }

      await tx
        .update(branchInventory)
        .set({ qtyReserved: inv.qtyReserved + item.qty })
        .where(eq(branchInventory.id, inv.id));

      const [variantRow] = await tx
        .select({
          sku: productVariants.sku,
          colorName: productVariants.colorName,
          priceDeltaMinor: productVariants.priceDeltaMinor,
          productName: products.name,
          basePriceMinor: products.basePriceMinor,
        })
        .from(productVariants)
        .innerJoin(products, eq(productVariants.productId, products.id))
        .where(eq(productVariants.id, item.variantId))
        .limit(1);

      const unitPriceMinor = (variantRow?.basePriceMinor ?? 0) + (variantRow?.priceDeltaMinor ?? 0);
      const lineTotalMinor = unitPriceMinor * item.qty;
      subtotalMinor += lineTotalMinor;

      snapshots.push({
        item,
        unitPriceMinor,
        lineTotalMinor,
        frameSnapshot: {
          sku: variantRow?.sku,
          productName: variantRow?.productName,
          colorName: variantRow?.colorName,
        },
      });
    }

    const orderNumber = `OPT-${Date.now()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const [order] = await tx
      .insert(orders)
      .values({
        tenantId: actor.tenantId,
        orderNumber,
        userId: actor.userId,
        fulfillmentBranchId: parsed.data.fulfillmentBranchId,
        fulfillmentMethod: parsed.data.fulfillmentMethod,
        status: "pending_payment",
        paymentStatus: "unpaid",
        subtotalMinor,
        totalMinor: subtotalMinor,
        shippingAddress: parsed.data.shippingAddress ?? null,
        idempotencyKey,
      })
      .returning();

    for (const snap of snapshots) {
      const [createdItem] = await tx
        .insert(orderItems)
        .values({
          orderId: order.id,
          variantId: snap.item.variantId,
          prescriptionId: snap.item.prescriptionId,
          rxVerificationStatus: snap.item.prescriptionId || snap.item.inlineRx ? "pending_review" : "not_required",
          qty: snap.item.qty,
          unitPriceMinor: snap.unitPriceMinor,
          lineTotalMinor: snap.lineTotalMinor,
          frameSnapshot: snap.frameSnapshot,
          rxSnapshot: snap.item.inlineRx ?? null,
        })
        .returning();

      await tx.insert(labJobs).values({
        tenantId: actor.tenantId,
        orderId: order.id,
        orderItemId: createdItem.id,
        branchId: parsed.data.fulfillmentBranchId,
        jobCode: `LAB-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
        stage: "queued",
      });
    }

    const provider = getPaymentProvider(parsed.data.paymentMethod);
    const paymentInit = provider.initiatePayment({
      orderNumber,
      amountMinor: subtotalMinor,
      currency: order.currency,
    });

    await tx.insert(payments).values({
      orderId: order.id,
      provider: paymentInit.provider,
      amountMinor: subtotalMinor,
      status: paymentInit.status,
    });

    await tx.insert(orderStatusEvents).values({
      orderId: order.id,
      fromStatus: null,
      toStatus: "pending_payment",
      actorUserId: actor.userId,
      note: paymentInit.instructions,
    });

    await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    return { idempotent: false, order, paymentInstructions: paymentInit.instructions };
  });

  return NextResponse.json(result, { status: result.idempotent ? 200 : 201 });
}
