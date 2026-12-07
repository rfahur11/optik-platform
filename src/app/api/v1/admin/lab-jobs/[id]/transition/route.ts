import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { labJobs, orders, orderItems, auditLogs } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { assertRole } from "@/lib/rbac";
import { assertLabJobTransition } from "@/core/state-machines/lab-job-fsm";
import type { OrderStatus } from "@/core/state-machines/order-fsm";

const LabTransitionSchema = z.object({
  targetStage: z.enum([
    "queued",
    "lab_edging",
    "qc_passed",
    "ready_for_pickup_or_shipped",
    "completed",
    "on_hold",
  ]),
  lensBatchLot: z.string().trim().max(80).optional(),
  trackingNumber: z.string().trim().max(80).optional(),
  qcChecklist: z
    .object({
      powerVerified: z.boolean().optional(),
      pdVerified: z.boolean().optional(),
      cosmeticClean: z.boolean().optional(),
      notes: z.string().max(300).optional(),
    })
    .optional(),
});

function mapLabStageToOrderStatus(
  stage: string,
  fulfillmentMethod: "delivery" | "branch_pickup"
): OrderStatus | null {
  if (stage === "lab_edging") return "in_lab";
  if (stage === "qc_passed") return "qc_passed";
  if (stage === "ready_for_pickup_or_shipped") {
    return fulfillmentMethod === "delivery" ? "shipped" : "ready_for_pickup";
  }
  if (stage === "completed") return "completed";
  return null;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getActorContext(req.headers);
  try {
    assertRole(actor, ["lab_staff", "optometrist", "branch_staff", "tenant_admin", "super_admin"]);
  } catch (err) {
    const code = err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: code === 401 ? "UNAUTHORIZED" : "FORBIDDEN" }, { status: code });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = LabTransitionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [job] = await tx
        .select()
        .from(labJobs)
        .where(and(eq(labJobs.id, id), eq(labJobs.tenantId, actor!.tenantId)))
        .for("update")
        .limit(1);

      if (!job) throw new Error("LAB_JOB_NOT_FOUND");

      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, job.orderId))
        .limit(1);
      const [item] = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.id, job.orderItemId))
        .limit(1);

      if (!order || !item) throw new Error("ORDER_NOT_FOUND");

      const mergedQc = { ...(job.qcChecklist ?? {}), ...(parsed.data.qcChecklist ?? {}) };
      assertLabJobTransition(job.stage, parsed.data.targetStage, {
        paymentStatus: order.paymentStatus,
        rxStatus: item.rxVerificationStatus,
        qcChecklist: mergedQc,
      });

      await tx
        .update(labJobs)
        .set({
          stage: parsed.data.targetStage,
          assignedLabStaffId: actor!.userId,
          lensBatchLot: parsed.data.lensBatchLot ?? job.lensBatchLot,
          trackingNumber: parsed.data.trackingNumber ?? job.trackingNumber,
          qcChecklist: mergedQc,
          updatedAt: new Date(),
        })
        .where(eq(labJobs.id, job.id));

      const nextOrderStatus = mapLabStageToOrderStatus(
        parsed.data.targetStage,
        order.fulfillmentMethod
      );
      if (nextOrderStatus) {
        await tx
          .update(orders)
          .set({ status: nextOrderStatus, updatedAt: new Date() })
          .where(eq(orders.id, order.id));
      }

      await tx.insert(auditLogs).values({
        tenantId: actor!.tenantId,
        actorUserId: actor!.userId,
        action: "LAB_STAGE_CHANGED",
        entityType: "lab_job",
        entityId: job.id,
        metadata: { from: job.stage, to: parsed.data.targetStage, jobCode: job.jobCode },
      });

      return { stage: parsed.data.targetStage, orderStatus: nextOrderStatus ?? order.status };
    });

    revalidatePath("/admin/orders");
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "LAB_TRANSITION_FAILED";
    const status = message.includes("NOT_FOUND") ? 404 : 409;
    return NextResponse.json({ error: message }, { status });
  }
}
