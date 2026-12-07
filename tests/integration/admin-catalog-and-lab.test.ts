import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getCatalog, POST as createCatalog } from "@/app/api/v1/admin/catalog/frames/route";
import { DELETE as deleteCatalog } from "@/app/api/v1/admin/catalog/frames/[id]/route";
import { GET as getLabJobs } from "@/app/api/v1/admin/lab-jobs/route";
import { PATCH as transitionLabJob } from "@/app/api/v1/admin/lab-jobs/[id]/transition/route";

describe("Admin Catalog CRUD & LabJobs RBAC", () => {
  it("blocks unauthenticated callers on admin catalog and lab job routes", async () => {
    const catGet = await getCatalog(
      new NextRequest("http://localhost:3000/api/v1/admin/catalog/frames")
    );
    expect(catGet.status).toBe(401);

    const catPost = await createCatalog(
      new NextRequest("http://localhost:3000/api/v1/admin/catalog/frames", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(catPost.status).toBe(401);

    const catDel = await deleteCatalog(
      new NextRequest("http://localhost:3000/api/v1/admin/catalog/frames/123", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "123" }) }
    );
    expect(catDel.status).toBe(401);

    const labGet = await getLabJobs(
      new NextRequest("http://localhost:3000/api/v1/admin/lab-jobs")
    );
    expect(labGet.status).toBe(401);

    const labPatch = await transitionLabJob(
      new NextRequest("http://localhost:3000/api/v1/admin/lab-jobs/123/transition", {
        method: "PATCH",
        body: JSON.stringify({ targetStage: "lab_edging" }),
      }),
      { params: Promise.resolve({ id: "123" }) }
    );
    expect(labPatch.status).toBe(401);
  });
});
