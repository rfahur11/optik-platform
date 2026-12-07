import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import type { ActorContext, UserRole } from "@/lib/rbac";
import { resolveTenantBySlugOrDefault } from "@/lib/tenant";

export async function getActorContext(reqHeaders?: Headers): Promise<ActorContext | null> {
  const hdrs = reqHeaders ?? (await headers());
  const session = await auth.api.getSession({ headers: hdrs }).catch(() => null);
  if (!session?.user) return null;

  const user = session.user as unknown as {
    id: string;
    tenantId?: string | null;
    role?: string | null;
    assignedBranchId?: string | null;
  };

  const tenantId = user.tenantId ?? (await resolveTenantBySlugOrDefault()).id;
  return {
    tenantId,
    userId: user.id,
    role: (user.role as UserRole) ?? "customer",
    assignedBranchId: user.assignedBranchId ?? null,
  };
}
