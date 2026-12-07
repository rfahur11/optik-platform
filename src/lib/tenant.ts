import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tenants } from "@/db/schema";

export async function resolveTenantBySlugOrDefault(slug?: string) {
  if (slug) {
    const [found] = await db.select().from(tenants).where(eq(tenants.slug, slug)).limit(1);
    if (found) return found;
  }
  const [fallback] = await db.select().from(tenants).where(eq(tenants.isActive, true)).limit(1);
  if (!fallback) {
    throw new Error("NO_ACTIVE_TENANT_CONFIGURED");
  }
  return fallback;
}
