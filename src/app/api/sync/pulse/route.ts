import { NextRequest, NextResponse } from "next/server";
import { getSyncPulse } from "@/services/sync";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const tenantId = req.nextUrl.searchParams.get("tenantId") ?? undefined;
  try {
    const pulse = await getSyncPulse(tenantId);
    return NextResponse.json(pulse, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[sync/pulse] Failed to query delta pulse:", err);
    return NextResponse.json(
      { error: "SYNC_PULSE_UNAVAILABLE" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
