import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST, DELETE } from "@/app/api/v1/cart/route";

describe("Cart API Contract", () => {
  it("returns 401 when unauthenticated caller posts or deletes cart item", async () => {
    const postReq = new NextRequest("http://localhost:3000/api/v1/cart", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const postRes = await POST(postReq);
    expect(postRes.status).toBe(401);

    const delReq = new NextRequest("http://localhost:3000/api/v1/cart?itemId=123", {
      method: "DELETE",
    });
    const delRes = await DELETE(delReq);
    expect(delRes.status).toBe(401);
  });
});
