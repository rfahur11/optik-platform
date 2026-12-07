import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/v1/optical/validate-configuration/route";

describe("Validate Configuration API Contract", () => {
  it("rejects malformed UUID payload with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/optical/validate-configuration", {
      method: "POST",
      body: JSON.stringify({ productId: "not-a-uuid", variantId: "bad" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("INVALID_PAYLOAD");
  });
});
