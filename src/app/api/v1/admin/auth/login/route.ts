import { NextRequest, NextResponse } from "next/server";
import { and, eq, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { auth } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { resolveTenantBySlugOrDefault } from "@/lib/tenant";

const StaffLoginSchema = z.object({
  identifier: z.string().trim().min(2).max(120),
  password: z.string().min(6).max(200),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = StaffLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_CREDENTIALS_PAYLOAD" }, { status: 400 });
  }

  const tenant = await resolveTenantBySlugOrDefault();
  const ident = parsed.data.identifier;

  const [staff] = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.tenantId, tenant.id),
        or(eq(users.username, ident), eq(users.email, ident.toLowerCase()))
      )
    )
    .limit(1);

  if (!staff || !isStaffRole(staff.role)) {
    return NextResponse.json({ error: "INVALID_STAFF_CREDENTIALS" }, { status: 401 });
  }

  const authResponse = await auth.api.signInEmail({
    body: {
      email: staff.email,
      password: parsed.data.password,
    },
    headers: req.headers,
    asResponse: true,
  });

  if (!authResponse.ok) {
    return NextResponse.json({ error: "INVALID_STAFF_CREDENTIALS" }, { status: 401 });
  }

  const out = NextResponse.json({
    ok: true,
    user: {
      id: staff.id,
      name: staff.name,
      username: staff.username,
      role: staff.role,
    },
  });

  const setCookie = authResponse.headers.get("set-cookie");
  if (setCookie) {
    out.headers.set("set-cookie", setCookie);
  }
  return out;
}
