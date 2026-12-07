import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getQueue } from "@/app/api/v1/admin/rx-queue/route";
import { PATCH as verifyRx } from "@/app/api/v1/admin/order-items/[id]/rx-verify/route";

describe("Optometrist Rx Verification API Contract", () => {
  it("returns 401 when unauthenticated caller accesses rx-queue or rx-verify", async () => {
    const qRes = await getQueue(new NextRequest("http://localhost:3000/api/v1/admin/rx-queue"));
    expect(qRes.status).toBe(401);

    const vRes = await verifyRx(
      new NextRequest("http://localhost:3000/api/v1/admin/order-items/123/rx-verify", {
        method: "PATCH",
        body: JSON.stringify({ decision: "approved" }),
      }),
      { params: Promise.resolve({ id: "123" }) }
    );
    expect(vRes.status).toBe(401);
  });
});
