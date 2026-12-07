import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/services/sync", () => ({
  getSyncPulse: vi.fn(async () => ({
    o: [1733500000, 3],
    r: [1733500000, 2],
    l: [1733500000, 1],
    i: [1733500000, 12],
    t: 1733500000,
  })),
}));

import { GET } from "@/app/api/sync/pulse/route";

describe("GET /api/sync/pulse", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns compact <150B pulse fingerprint with no-store headers", async () => {
    const res = await GET(new NextRequest("http://localhost:3000/api/sync/pulse"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");

    const raw = await res.text();
    expect(raw.length).toBeLessThan(150);
    const parsed = JSON.parse(raw);
    expect(parsed.o).toEqual([1733500000, 3]);
    expect(parsed.l).toEqual([1733500000, 1]);
  });
});
