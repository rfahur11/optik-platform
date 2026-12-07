import { NextRequest, NextResponse } from "next/server";
import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderItems, auditLogs } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { validatePrescription } from "@/core/optical/rx-validator";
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

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "MULTIPART_FORM_REQUIRED" }, { status: 400 });
  }

  const orderItemId = String(formData.get("orderItemId") ?? "");
  if (!UUID_REGEX.test(orderItemId)) {
    return NextResponse.json({ error: "INVALID_ORDER_ITEM_ID" }, { status: 400 });
  }

  const [item] = await db
    .select()
    .from(orderItems)
    .where(and(eq(orderItems.id, orderItemId), eq(orderItems.orderId, order.id)))
    .limit(1);

  if (!item) {
    return NextResponse.json({ error: "ORDER_ITEM_NOT_FOUND" }, { status: 404 });
  }

  if (
    item.rxVerificationStatus !== "needs_clarification" &&
    item.rxVerificationStatus !== "pending_review"
  ) {
    return NextResponse.json(
      { error: "RX_RESUBMIT_NOT_ALLOWED_IN_CURRENT_STATE" },
      { status: 409 }
    );
  }

  const parseNum = (name: string) => {
    const raw = formData.get(name);
    if (raw === null || String(raw).trim() === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : NaN;
  };

  const rxValidation = validatePrescription({
    label: "Customer Clarified Rx",
    rxCategory: "eyeglasses",
    pdType: formData.get("pdType") === "dual" ? "dual" : "single",
    singlePd: parseNum("singlePd") ?? undefined,
    odPd: parseNum("odPd") ?? undefined,
    osPd: parseNum("osPd") ?? undefined,
    od: {
      sph: parseNum("odSph") ?? 0,
      cyl: parseNum("odCyl") ?? 0,
      axis: parseNum("odAxis"),
      add: parseNum("odAdd"),
    },
    os: {
      sph: parseNum("osSph") ?? 0,
      cyl: parseNum("osCyl") ?? 0,
      axis: parseNum("osAxis"),
      add: parseNum("osAdd"),
    },
  });

  if (!rxValidation.valid) {
    return NextResponse.json(
      { error: "INVALID_RX", details: rxValidation.errors },
      { status: 400 }
    );
  }

  let documentKey = (item.rxSnapshot?.documentKey as string | undefined) ?? null;
  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    const bytes = Buffer.from(await file.arrayBuffer());
    const storage = getStorageAdapter();
    const uploaded = await storage.putObject({
      tenantId: order.tenantId,
      kind: "rx",
      mimeType: file.type,
      bytes,
      originalName: file.name,
    });
    documentKey = uploaded.key;
  }

  await db
    .update(orderItems)
    .set({
      rxVerificationStatus: "pending_review",
      rxSnapshot: {
        ...(item.rxSnapshot ?? {}),
        od: {
          sph: parseNum("odSph") ?? 0,
          cyl: parseNum("odCyl") ?? 0,
          axis: parseNum("odAxis"),
          add: parseNum("odAdd"),
        },
        os: {
          sph: parseNum("osSph") ?? 0,
          cyl: parseNum("osCyl") ?? 0,
          axis: parseNum("osAxis"),
          add: parseNum("osAdd"),
        },
        pdType: formData.get("pdType") === "dual" ? "dual" : "single",
        singlePd: parseNum("singlePd"),
        odPd: parseNum("odPd"),
        osPd: parseNum("osPd"),
        documentKey,
        resubmittedAt: new Date().toISOString(),
      },
    })
    .where(eq(orderItems.id, item.id));

  await db
    .update(orders)
    .set({ updatedAt: new Date() })
    .where(eq(orders.id, order.id));

  await db.insert(auditLogs).values({
    tenantId: order.tenantId,
    actorUserId: actor?.userId ?? order.userId,
    action: "RX_CLARIFICATION_SUBMITTED",
    entityType: "order_item",
    entityId: item.id,
    metadata: { orderNumber: order.orderNumber, hasNewFile: file instanceof File && file.size > 0 },
  });

  return NextResponse.json({ status: "pending_review", documentKey });
}
