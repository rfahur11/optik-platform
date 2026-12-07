import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { LocalFsStorageAdapter } from "@/services/storage/storage.adapter";
import { POST as createRx } from "@/app/api/v1/prescriptions/route";

describe("StorageAdapter & Prescriptions API", () => {
  it("rejects unsupported MIME types and path traversal", async () => {
    const adapter = new LocalFsStorageAdapter("./storage/test-uploads");
    await expect(
      adapter.putObject({
        tenantId: "t1",
        kind: "rx",
        mimeType: "application/x-msdownload",
        bytes: Buffer.from("bad"),
        originalName: "malware.exe",
      })
    ).rejects.toThrow("UNSUPPORTED_MIME_TYPE");

    await expect(adapter.getObjectBytes("../../etc/passwd")).rejects.toThrow("INVALID_STORAGE_KEY");
  });

  it("stores and reads valid PDF upload locally", async () => {
    const adapter = new LocalFsStorageAdapter("./storage/test-uploads");
    const { key } = await adapter.putObject({
      tenantId: "t1",
      kind: "rx",
      mimeType: "application/pdf",
      bytes: Buffer.from("%PDF-1.4 test"),
      originalName: "resep.pdf",
    });
    const read = await adapter.getObjectBytes(key);
    expect(read.toString()).toContain("%PDF-1.4");
    await adapter.deleteObject(key);
  });

  it("returns 401 when unauthenticated caller posts prescription", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/prescriptions", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const res = await createRx(req);
    expect(res.status).toBe(401);
  });
});
