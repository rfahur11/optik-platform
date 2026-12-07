import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getActorContext } from "@/lib/session";

export async function GET(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const items = await db
    .select()
    .from(orders)
    .where(and(eq(orders.tenantId, actor.tenantId), eq(orders.userId, actor.userId)))
    .orderBy(desc(orders.createdAt));

  const fingerprint = items.map((o) => `${o.id}:${o.status}:${o.paymentStatus}`).join("|");
  return NextResponse.json({ items, fingerprint });
}
