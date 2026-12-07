import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as listAdminOrders } from "@/app/api/v1/admin/orders/route";
import { PATCH as patchFulfillment } from "@/app/api/v1/admin/orders/[id]/fulfillment/route";

describe("Admin Fulfillment API Contract", () => {
  it("returns 401 when unauthenticated caller accesses admin orders or fulfillment", async () => {
    const listRes = await listAdminOrders(
      new NextRequest("http://localhost:3000/api/v1/admin/orders")
    );
    expect(listRes.status).toBe(401);

    const patchRes = await patchFulfillment(
      new NextRequest("http://localhost:3000/api/v1/admin/orders/123/fulfillment", {
        method: "PATCH",
        body: JSON.stringify({ action: "confirm_payment" }),
      }),
      { params: Promise.resolve({ id: "123" }) }
    );
    expect(patchRes.status).toBe(401);
  });
});
