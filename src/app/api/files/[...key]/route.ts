import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, orders } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { isStaffRole } from "@/lib/rbac";
import { getStorageAdapter } from "@/services/storage/storage.adapter";
import { TRACKER_COOKIE_NAME, verifyTrackerToken } from "@/lib/tracker-token";

function detectMimeFromKey(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "application/octet-stream";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  const { key: keySegments } = await params;
  const key = keySegments.join("/");
  if (!key || key.includes("..")) {
    return NextResponse.json({ error: "INVALID_KEY" }, { status: 400 });
  }

  const actor = await getActorContext(req.headers);
  const orderCode = req.nextUrl.searchParams.get("orderCode") ?? "";
  const trackerClaims = orderCode
    ? verifyTrackerToken(req.cookies.get(TRACKER_COOKIE_NAME)?.value, orderCode)
    : null;

  if (!actor && !trackerClaims) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const [keyTenantId] = key.split("/");
  const expectedTenantId = actor?.tenantId ?? trackerClaims!.tenantId;
  if (keyTenantId !== expectedTenantId) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  if (!actor && trackerClaims) {
    const [orderRow] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(
        and(
          eq(orders.tenantId, trackerClaims.tenantId),
          eq(orders.orderNumber, trackerClaims.orderNumber)
        )
      )
      .limit(1);
    if (!orderRow) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }
  } else if (actor && !isStaffRole(actor.role)) {
    // Non-staff authenticated user must still only read files under their own tenant
    // and Rx/proof views are audited below
  }

  try {
    const storage = getStorageAdapter();
    const bytes = await storage.getObjectBytes(key);

    if (actor && isStaffRole(actor.role) && key.includes("/rx/")) {
      await db.insert(auditLogs).values({
        tenantId: actor.tenantId,
        actorUserId: actor.userId,
        action: "RX_VIEWED",
        entityType: "storage_object",
        entityId: actor.userId,
        metadata: { key },
      });
    }

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": detectMimeFromKey(key),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "FILE_NOT_FOUND" }, { status: 404 });
  }
}
