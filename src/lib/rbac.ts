export type UserRole =
  | "customer"
  | "branch_staff"
  | "optometrist"
  | "lab_staff"
  | "tenant_admin"
  | "super_admin";

export const STAFF_ROLES: UserRole[] = [
  "branch_staff",
  "optometrist",
  "lab_staff",
  "tenant_admin",
  "super_admin",
];

export interface ActorContext {
  tenantId: string;
  userId: string;
  role: UserRole;
  assignedBranchId: string | null;
}

export function assertRole(actor: ActorContext | null, allowed: UserRole[]): ActorContext {
  if (!actor) {
    throw new Error("UNAUTHORIZED");
  }
  if (!allowed.includes(actor.role)) {
    throw new Error("FORBIDDEN");
  }
  return actor;
}

export function assertTenantScope(actor: ActorContext, targetTenantId: string): void {
  if (actor.role === "super_admin") return;
  if (actor.tenantId !== targetTenantId) {
    throw new Error("FORBIDDEN_TENANT_SCOPE");
  }
}

export function assertOwnerOrStaff(actor: ActorContext, ownerUserId: string): void {
  if (actor.role === "customer" && actor.userId !== ownerUserId) {
    throw new Error("FORBIDDEN_BOLA");
  }
}

export function isStaffRole(role: UserRole): boolean {
  return role !== "customer";
}
