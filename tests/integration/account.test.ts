import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getOrders } from "@/app/api/v1/orders/route";
import { POST as postAppt } from "@/app/api/v1/appointments/route";

describe("Customer Account API Contract", () => {
  it("returns 401 when unauthenticated caller accesses orders or appointments", async () => {
    const ordRes = await getOrders(new NextRequest("http://localhost:3000/api/v1/orders"));
    expect(ordRes.status).toBe(401);

    const apptRes = await postAppt(
      new NextRequest("http://localhost:3000/api/v1/appointments", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(apptRes.status).toBe(401);
  });
});
