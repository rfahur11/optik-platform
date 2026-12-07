import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { signTrackerToken, verifyTrackerToken } from "@/lib/tracker-token";
import { GET as getOrderDetail } from "@/app/api/v1/orders/[id]/route";
import { POST as clarifyRx } from "@/app/api/v1/orders/[id]/rx-clarify/route";

describe("Order Tracker BOLA & Signed Token Guard", () => {
  it("verifies signed tracker tokens strictly for the matching order number", () => {
    const token = signTrackerToken({
      tenantId: "00000000-0000-0000-0000-000000000001",
      orderNumber: "OPT-1001",
    });

    const valid = verifyTrackerToken(token, "OPT-1001");
    expect(valid?.orderNumber).toBe("OPT-1001");

    expect(verifyTrackerToken(token, "OPT-9999")).toBeNull();
    expect(verifyTrackerToken(`${token}tampered`, "OPT-1001")).toBeNull();
  });

  it("blocks unauthenticated and unverified callers on order tracker endpoints", async () => {
    const getRes = await getOrderDetail(
      new NextRequest("http://localhost:3000/api/v1/orders/OPT-1001"),
      { params: Promise.resolve({ id: "OPT-1001" }) }
    );
    expect(getRes.status).toBe(401);

    const clarifyRes = await clarifyRx(
      new NextRequest("http://localhost:3000/api/v1/orders/OPT-1001/rx-clarify", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "OPT-1001" }) }
    );
    expect(clarifyRes.status).toBe(401);
  });
});
