import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray, notInArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  products,
  productVariants,
  branchInventory,
  orderItems,
  orders,
} from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { assertRole } from "@/lib/rbac";

const UpdateFrameSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  basePriceMinor: z.number().int().min(10000).optional(),
  isActive: z.boolean().optional(),
  qtyOnHand: z.number().int().min(0).max(10000).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["branch_staff", "tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = UpdateFrameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id), eq(products.tenantId, actor!.tenantId)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "FRAME_NOT_FOUND" }, { status: 404 });
  }

  try {
    await db.transaction(async (tx) => {
      if (
        parsed.data.name !== undefined ||
        parsed.data.basePriceMinor !== undefined ||
        parsed.data.isActive !== undefined
      ) {
        await tx
          .update(products)
          .set({
            ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
            ...(parsed.data.basePriceMinor !== undefined
              ? { basePriceMinor: parsed.data.basePriceMinor }
              : {}),
            ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
          })
          .where(eq(products.id, id));
      }

      if (parsed.data.qtyOnHand !== undefined) {
        const variants = await tx
          .select({ id: productVariants.id })
          .from(productVariants)
          .where(eq(productVariants.productId, id));
        const variantIds = variants.map((v) => v.id);
        if (variantIds.length > 0) {
          const invRows = await tx
            .select()
            .from(branchInventory)
            .where(
              and(
                eq(branchInventory.tenantId, actor!.tenantId),
                inArray(branchInventory.variantId, variantIds)
              )
            )
            .for("update");

          for (const inv of invRows) {
            if (parsed.data.qtyOnHand < inv.qtyReserved) {
              throw new Error("QTY_BELOW_RESERVED");
            }
            await tx
              .update(branchInventory)
              .set({ qtyOnHand: parsed.data.qtyOnHand, updatedAt: new Date() })
              .where(eq(branchInventory.id, inv.id));
          }
        }
      }
    });

    return NextResponse.json({ updated: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UPDATE_FAILED";
    return NextResponse.json({ error: msg }, { status: msg === "QTY_BELOW_RESERVED" ? 409 : 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const { id } = await params;
  const [existing] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id), eq(products.tenantId, actor!.tenantId)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "FRAME_NOT_FOUND" }, { status: 404 });
  }

  const variants = await db
    .select({ id: productVariants.id })
    .from(productVariants)
    .where(eq(productVariants.productId, id));

  const variantIds = variants.map((v) => v.id);
  if (variantIds.length > 0) {
    const activeOrders = await db
      .select({ orderId: orders.id })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(
        and(
          eq(orders.tenantId, actor!.tenantId),
          inArray(orderItems.variantId, variantIds),
          notInArray(orders.status, ["completed", "cancelled", "refunded"])
        )
      )
      .limit(1);

    if (activeOrders.length > 0) {
      return NextResponse.json(
        { error: "FRAME_TIED_TO_ACTIVE_ORDERS" },
        { status: 409 }
      );
    }

    const allRefs = await db
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(inArray(orderItems.variantId, variantIds))
      .limit(1);

    if (allRefs.length > 0) {
      await db.update(products).set({ isActive: false }).where(eq(products.id, id));
      return NextResponse.json({ archived: true, deleted: false });
    }
  }

  await db.delete(products).where(eq(products.id, id));
  return NextResponse.json({ deleted: true });
}
