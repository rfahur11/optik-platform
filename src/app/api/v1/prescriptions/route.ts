import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { prescriptions } from "@/db/schema";
import { getActorContext } from "@/lib/session";
import { PrescriptionInputSchema } from "@/schemas";
import { validatePrescription } from "@/core/optical/rx-validator";

export async function GET(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const items = await db
    .select()
    .from(prescriptions)
    .where(and(eq(prescriptions.tenantId, actor.tenantId), eq(prescriptions.userId, actor.userId)))
    .orderBy(desc(prescriptions.createdAt));

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = PrescriptionInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_PAYLOAD", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const rxCheck = validatePrescription(parsed.data);
  if (!rxCheck.valid) {
    return NextResponse.json({ error: "INVALID_RX", details: rxCheck.errors }, { status: 422 });
  }

  const data = parsed.data;
  const [created] = await db
    .insert(prescriptions)
    .values({
      tenantId: actor.tenantId,
      userId: actor.userId,
      label: data.label,
      rxCategory: data.rxCategory,
      pdType: data.pdType,
      singlePd: data.singlePd?.toString() ?? null,
      odSph: data.od.sph?.toString() ?? null,
      odCyl: data.od.cyl?.toString() ?? null,
      odAxis: data.od.axis ?? null,
      odAdd: data.od.add?.toString() ?? null,
      odPd: data.odPd?.toString() ?? null,
      osSph: data.os.sph?.toString() ?? null,
      osCyl: data.os.cyl?.toString() ?? null,
      osAxis: data.os.axis ?? null,
      osAdd: data.os.add?.toString() ?? null,
      osPd: data.osPd?.toString() ?? null,
      documentKey: data.documentKey ?? null,
      issuedAt: data.issuedAt ?? null,
      expiresAt: data.expiresAt ?? null,
      verificationStatus: "pending_review",
    })
    .returning();

  return NextResponse.json({ item: created }, { status: 201 });
}
