import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  PrescriptionInputSchema,
  ValidateConfigurationSchema,
  CheckoutInputSchema,
  PaymentProofInputSchema,
  RxVerifyInputSchema,
} from "../src/schemas";

function toJsonSchema(schema: z.ZodTypeAny) {
  return z.toJSONSchema(schema, { target: "openapi-3.0" });
}

const VerifyTrackerDto = z.object({ emailOrPhone: z.string().min(4).max(120) });
const StaffLoginDto = z.object({ identifier: z.string().min(2), password: z.string().min(6) });
const LabTransitionDto = z.object({
  targetStage: z.enum([
    "queued",
    "lab_edging",
    "qc_passed",
    "ready_for_pickup_or_shipped",
    "completed",
    "on_hold",
  ]),
  lensBatchLot: z.string().optional(),
  trackingNumber: z.string().optional(),
});

const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "Optik Platform API",
    version: "0.2.0",
    description:
      "Offline-generated OpenAPI 3.1 contract from Zod v4 DTO schemas (no public /api-docs surface).",
  },
  paths: {
    "/api/sync/pulse": {
      get: {
        summary: "Compact <100B Smart Delta-Sync fingerprint pulse",
        responses: { "200": { description: "Sync pulse vector" } },
      },
    },
    "/api/v1/optical/validate-configuration": {
      post: {
        summary: "Validate frame, lens package, coatings, and Rx compatibility",
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(ValidateConfigurationSchema) } },
        },
        responses: { "200": { description: "Valid configuration & price breakdown" } },
      },
    },
    "/api/v1/prescriptions": {
      post: {
        summary: "Create customer prescription",
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(PrescriptionInputSchema) } },
        },
        responses: { "201": { description: "Prescription created" } },
      },
    },
    "/api/v1/checkout": {
      post: {
        summary: "Atomic checkout with Idempotency-Key and FOR UPDATE stock lock",
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(CheckoutInputSchema) } },
        },
        responses: { "201": { description: "Order created" } },
      },
    },
    "/api/v1/orders/{id}/verify": {
      post: {
        summary: "Verify customer email or phone to unlock BOLA-safe tracker cookie",
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(VerifyTrackerDto) } },
        },
        responses: { "200": { description: "Tracker cookie issued" } },
      },
    },
    "/api/v1/orders/{id}/payment-proof": {
      post: {
        summary: "Attach manual bank transfer payment proof (multipart or JSON key)",
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(PaymentProofInputSchema) } },
        },
        responses: { "200": { description: "Payment proof recorded" } },
      },
    },
    "/api/v1/admin/auth/login": {
      post: {
        summary: "Staff username or email sign-in",
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(StaffLoginDto) } },
        },
        responses: { "200": { description: "Authenticated staff session" } },
      },
    },
    "/api/v1/admin/order-items/{id}/rx-verify": {
      patch: {
        summary: "Optometrist prescription verification decision",
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(RxVerifyInputSchema) } },
        },
        responses: { "200": { description: "Verification status updated" } },
      },
    },
    "/api/v1/admin/lab-jobs/{id}/transition": {
      patch: {
        summary: "Advance optical lab job stage (edging -> QC -> pickup/shipped -> completed)",
        requestBody: {
          required: true,
          content: { "application/json": { schema: toJsonSchema(LabTransitionDto) } },
        },
        responses: { "200": { description: "Lab stage transitioned" } },
      },
    },
  },
};

const postmanCollection = {
  info: {
    name: "Optik Platform API",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  item: Object.entries(openApiSpec.paths).map(([route, methods]) => {
    const [method, def] = Object.entries(methods)[0];
    return {
      name: `${method.toUpperCase()} ${route}`,
      request: {
        method: method.toUpperCase(),
        url: `{{baseUrl}}${route}`,
        description: (def as { summary: string }).summary,
      },
    };
  }),
};

const docsDir = path.resolve(process.cwd(), "docs");
mkdirSync(docsDir, { recursive: true });
writeFileSync(path.join(docsDir, "openapi.json"), JSON.stringify(openApiSpec, null, 2));
writeFileSync(path.join(docsDir, "postman-collection.json"), JSON.stringify(postmanCollection, null, 2));
console.log("Generated docs/openapi.json and docs/postman-collection.json");
