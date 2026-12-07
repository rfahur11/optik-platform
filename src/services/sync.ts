import { sql } from "drizzle-orm";
import { db } from "@/db";

export interface SyncPulsePayload {
  o: [number, number]; // [epochSeconds, count] orders
  r: [number, number]; // [epochSeconds, count] prescriptions
  l: [number, number]; // [epochSeconds, count] lab_jobs
  i: [number, number]; // [epochSeconds, count] branch_inventory
  t: number;           // epochSeconds tenants updated
}

interface RawSyncRow extends Record<string, unknown> {
  o_t: string | number | null;
  o_c: string | number | null;
  r_t: string | number | null;
  r_c: string | number | null;
  l_t: string | number | null;
  l_c: string | number | null;
  i_t: string | number | null;
  i_c: string | number | null;
  t_t: string | number | null;
}

export async function getSyncPulse(tenantId?: string): Promise<SyncPulsePayload> {
  const result = tenantId
    ? await db.execute<RawSyncRow>(sql`
        SELECT
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM orders WHERE tenant_id = ${tenantId}), 0) AS o_t,
          COALESCE((SELECT COUNT(*)::int FROM orders WHERE tenant_id = ${tenantId}), 0) AS o_c,
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM prescriptions WHERE tenant_id = ${tenantId}), 0) AS r_t,
          COALESCE((SELECT COUNT(*)::int FROM prescriptions WHERE tenant_id = ${tenantId}), 0) AS r_c,
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM lab_jobs WHERE tenant_id = ${tenantId}), 0) AS l_t,
          COALESCE((SELECT COUNT(*)::int FROM lab_jobs WHERE tenant_id = ${tenantId}), 0) AS l_c,
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM branch_inventory WHERE tenant_id = ${tenantId}), 0) AS i_t,
          COALESCE((SELECT COUNT(*)::int FROM branch_inventory WHERE tenant_id = ${tenantId}), 0) AS i_c,
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(created_at))::bigint FROM tenants WHERE id = ${tenantId}), 0) AS t_t
      `)
    : await db.execute<RawSyncRow>(sql`
        SELECT
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM orders), 0) AS o_t,
          COALESCE((SELECT COUNT(*)::int FROM orders), 0) AS o_c,
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM prescriptions), 0) AS r_t,
          COALESCE((SELECT COUNT(*)::int FROM prescriptions), 0) AS r_c,
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM lab_jobs), 0) AS l_t,
          COALESCE((SELECT COUNT(*)::int FROM lab_jobs), 0) AS l_c,
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(updated_at))::bigint FROM branch_inventory), 0) AS i_t,
          COALESCE((SELECT COUNT(*)::int FROM branch_inventory), 0) AS i_c,
          COALESCE((SELECT EXTRACT(EPOCH FROM MAX(created_at))::bigint FROM tenants), 0) AS t_t
      `);

  const row = result.rows?.[0] ?? (result as unknown as RawSyncRow[])?.[0];

  return {
    o: [Number(row?.o_t ?? 0), Number(row?.o_c ?? 0)],
    r: [Number(row?.r_t ?? 0), Number(row?.r_c ?? 0)],
    l: [Number(row?.l_t ?? 0), Number(row?.l_c ?? 0)],
    i: [Number(row?.i_t ?? 0), Number(row?.i_c ?? 0)],
    t: Number(row?.t_t ?? 0),
  };
}
