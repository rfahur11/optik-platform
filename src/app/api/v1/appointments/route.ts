import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { appointments } from "@/db/schema";
import { getActorContext } from "@/lib/session";

const CreateAppointmentSchema = z.object({
  branchId: z.string().uuid(),
  scheduledAt: z.string().datetime(),
  type: z.enum(["eye_exam", "contact_fit", "frame_adjustment"]).default("eye_exam"),
  notes: z.string().max(300).optional(),
});

export async function GET(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const items = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.tenantId, actor.tenantId), eq(appointments.userId, actor.userId)))
    .orderBy(desc(appointments.scheduledAt));

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(appointments)
    .values({
      tenantId: actor.tenantId,
      branchId: parsed.data.branchId,
      userId: actor.userId,
      scheduledAt: new Date(parsed.data.scheduledAt),
      type: parsed.data.type,
      notes: parsed.data.notes ?? null,
    })
    .returning();

  return NextResponse.json({ item: created }, { status: 201 });
}
