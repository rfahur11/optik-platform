import { NextRequest, NextResponse } from "next/server";
import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { orders, payments } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { PaymentProofInputSchema } from "@/schemas";
import { getStorageAdapter } from "@/services/storage/storage.adapter";
import { TRACKER_COOKIE_NAME, verifyTrackerToken } from "@/lib/tracker-token";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: orderIdentifier } = await params;
  const actor = await getActorContext(req.headers);
  const trackerClaims = verifyTrackerToken(
    req.cookies.get(TRACKER_COOKIE_NAME)?.value,
    orderIdentifier
  );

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
  const isVerifiedTracker =
    trackerClaims &&
    trackerClaims.tenantId === order.tenantId &&
    trackerClaims.orderNumber.toUpperCase() === order.orderNumber.toUpperCase();

  if (!isOwner && !isVerifiedTracker) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const contentType = req.headers.get("content-type") ?? "";
  let proofFileKey: string;

  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData().catch(() => null);
    const file = formData?.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "FILE_REQUIRED" }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    try {
      const storage = getStorageAdapter();
      const uploaded = await storage.putObject({
        tenantId: order.tenantId,
        kind: "payment_proof",
        mimeType: file.type,
        bytes,
        originalName: file.name,
      });
      proofFileKey = uploaded.key;
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "UPLOAD_FAILED" },
        { status: 400 }
      );
    }
  } else {
    const body = await req.json().catch(() => null);
    const parsed = PaymentProofInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    proofFileKey = parsed.data.proofFileKey;
  }

  await db
    .update(payments)
    .set({
      proofFileKey,
      status: "pending_verification",
    })
    .where(eq(payments.orderId, order.id));

  await db
    .update(orders)
    .set({ paymentStatus: "pending_verification", updatedAt: new Date() })
    .where(eq(orders.id, order.id));

  return NextResponse.json({ status: "pending_verification", proofFileKey });
}
