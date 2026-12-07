import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET, PATCH } from "@/app/api/v1/admin/settings/route";

describe("Tenant White-Label Settings API Contract", () => {
  it("returns 401 when unauthenticated caller accesses settings", async () => {
    const getRes = await GET(new NextRequest("http://localhost:3000/api/v1/admin/settings"));
    expect(getRes.status).toBe(401);

    const patchRes = await PATCH(
      new NextRequest("http://localhost:3000/api/v1/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({ name: "Test" }),
      })
    );
    expect(patchRes.status).toBe(401);
  });
});
