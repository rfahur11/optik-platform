import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders, users } from "@/db/schema";
import { resolveTenantBySlugOrDefault } from "@/lib/tenant";
import { signTrackerToken, TRACKER_COOKIE_NAME } from "@/lib/tracker-token";

const VerifyTrackerSchema = z.object({
  emailOrPhone: z.string().trim().min(4).max(120),
});

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  return digits;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: orderCode } = await params;
  const body = await req.json().catch(() => null);
  const parsed = VerifyTrackerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_VERIFICATION_INPUT" }, { status: 400 });
  }

  const tenant = await resolveTenantBySlugOrDefault(
    req.nextUrl.searchParams.get("tenant") ?? undefined
  );

  const [row] = await db
    .select({
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      tenantId: orders.tenantId,
      email: users.email,
      phone: users.phone,
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .where(and(eq(orders.tenantId, tenant.id), eq(orders.orderNumber, orderCode.trim())))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
  }

  const input = parsed.data.emailOrPhone.trim();
  const emailMatch = input.toLowerCase() === row.email.toLowerCase();
  const phoneMatch =
    Boolean(row.phone) &&
    normalizePhone(input) !== "" &&
    normalizePhone(input) === normalizePhone(row.phone ?? "");

  if (!emailMatch && !phoneMatch) {
    return NextResponse.json({ error: "VERIFICATION_MISMATCH" }, { status: 403 });
  }

  const token = signTrackerToken({
    tenantId: row.tenantId,
    orderNumber: row.orderNumber,
  });

  const res = NextResponse.json({ verified: true, orderNumber: row.orderNumber });
  res.cookies.set(TRACKER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 3600,
  });
  return res;
}
