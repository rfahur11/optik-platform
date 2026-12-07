import { NextRequest, NextResponse } from "next/server";
import { getActorContext } from "@/lib/session";
import { getStorageAdapter } from "@/services/storage/storage.adapter";

export async function POST(req: NextRequest) {
  const actor = await getActorContext(req.headers);
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "FILE_REQUIRED" }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    const storage = getStorageAdapter();
    const { key } = await storage.putObject({
      tenantId: actor.tenantId,
      kind: "rx",
      mimeType: file.type,
      bytes,
      originalName: file.name,
    });
    return NextResponse.json({ key }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "UPLOAD_FAILED";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
