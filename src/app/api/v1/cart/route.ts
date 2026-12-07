import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { carts, cartItems } from "@/db/schema";
import { getActorContext } from "@/lib/session";

const AddCartItemSchema = z.object({
  variantId: z.string().uuid(),
  qty: z.number().int().min(1).max(10).default(1),
  lensPackageId: z.string().uuid().nullable().optional(),
  coatingIds: z.array(z.string().uuid()).default([]),
  prescriptionId: z.string().uuid().nullable().optional(),
  inlineRx: z.record(z.string(), z.unknown()).nullable().optional(),
  contactLensConfig: z.record(z.string(), z.unknown()).nullable().optional(),
});

export async function GET(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const [cart] = await db
    .select()
    .from(carts)
    .where(and(eq(carts.tenantId, actor.tenantId), eq(carts.userId, actor.userId)))
    .limit(1);

  if (!cart) {
    return NextResponse.json({ items: [] });
  }

  const items = await db.select().from(cartItems).where(eq(cartItems.cartId, cart.id));
  return NextResponse.json({ cartId: cart.id, items });
}

export async function POST(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = AddCartItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  let [cart] = await db
    .select()
    .from(carts)
    .where(and(eq(carts.tenantId, actor.tenantId), eq(carts.userId, actor.userId)))
    .limit(1);

  if (!cart) {
    [cart] = await db
      .insert(carts)
      .values({ tenantId: actor.tenantId, userId: actor.userId })
      .returning();
  }

  const [inserted] = await db
    .insert(cartItems)
    .values({
      cartId: cart.id,
      variantId: parsed.data.variantId,
      qty: parsed.data.qty,
      lensPackageId: parsed.data.lensPackageId ?? null,
      coatingIds: parsed.data.coatingIds,
      prescriptionId: parsed.data.prescriptionId ?? null,
      inlineRx: parsed.data.inlineRx ?? null,
      contactLensConfig: parsed.data.contactLensConfig ?? null,
    })
    .returning();

  return NextResponse.json({ item: inserted }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const itemId = req.nextUrl.searchParams.get("itemId");
  if (!itemId) {
    return NextResponse.json({ error: "ITEM_ID_REQUIRED" }, { status: 400 });
  }

  const [cart] = await db
    .select()
    .from(carts)
    .where(and(eq(carts.tenantId, actor.tenantId), eq(carts.userId, actor.userId)))
    .limit(1);

  if (!cart) {
    return NextResponse.json({ error: "CART_NOT_FOUND" }, { status: 404 });
  }

  await db
    .delete(cartItems)
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));

  return NextResponse.json({ deleted: true });
}
