import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/v1/catalog/frames/route";

describe("Catalog Frames API Contract", () => {
  it("rejects invalid rimType query parameter with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/catalog/frames?rimType=invalid_rim");
    const res = await GET(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("INVALID_QUERY");
  });
});
