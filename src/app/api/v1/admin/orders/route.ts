import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { assertRole } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["branch_staff", "optometrist", "tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const items = await db
    .select()
    .from(orders)
    .where(eq(orders.tenantId, actor!.tenantId))
    .orderBy(desc(orders.createdAt));

  const fingerprint = items.map((o) => `${o.id}:${o.status}:${o.paymentStatus}`).join("|");
  return NextResponse.json({ items, fingerprint });
}
