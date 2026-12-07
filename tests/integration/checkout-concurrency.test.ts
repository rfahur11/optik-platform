import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { POST as checkoutPost } from "@/app/api/v1/checkout/route";
import {
  getPaymentProvider,
  verifyWebhookSignature,
} from "@/services/payment/payment.adapter";

describe("Payment Adapter & Checkout Contract", () => {
  it("supports manual_transfer and pay_at_branch adapters", () => {
    const manual = getPaymentProvider("manual_transfer").initiatePayment({
      orderNumber: "OPT-1",
      amountMinor: 500000,
      currency: "IDR",
    });
    expect(manual.status).toBe("unpaid");
    expect(manual.instructions).toContain("OPT-1");

    const branch = getPaymentProvider("pay_at_branch").initiatePayment({
      orderNumber: "OPT-2",
      amountMinor: 500000,
      currency: "IDR",
    });
    expect(branch.provider).toBe("pay_at_branch");
  });

  it("verifies HMAC webhook signature and rejects expired replay", () => {
    const secret = "test-secret";
    const payload = JSON.stringify({ event: "paid" });
    const now = Date.now();
    const sig = crypto.createHmac("sha256", secret).update(`${now}.${payload}`).digest("hex");

    expect(verifyWebhookSignature(payload, sig, now, secret)).toBe(true);
    expect(verifyWebhookSignature(payload, sig, now - 400_000, secret)).toBe(false);
  });

  it("returns 401 on unauthenticated checkout", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/checkout", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const res = await checkoutPost(req);
    expect(res.status).toBe(401);
  });
});
