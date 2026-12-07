import { NextRequest, NextResponse } from "next/server";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  return NextResponse.json(
    { error: `EXTERNAL_GATEWAY_NOT_CONFIGURED:${provider}` },
    { status: 501 }
  );
}
