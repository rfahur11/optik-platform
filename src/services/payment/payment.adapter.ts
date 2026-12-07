import crypto from "node:crypto";

export type PaymentMethod = "manual_transfer" | "pay_at_branch";

export interface PaymentInitiationResult {
  provider: PaymentMethod;
  status: "unpaid" | "pending_verification";
  instructions: string;
}

export interface PaymentProvider {
  readonly name: PaymentMethod;
  initiatePayment(params: { orderNumber: string; amountMinor: number; currency: string }): PaymentInitiationResult;
}

export class ManualTransferProvider implements PaymentProvider {
  readonly name = "manual_transfer" as const;

  initiatePayment(params: { orderNumber: string; amountMinor: number; currency: string }): PaymentInitiationResult {
    return {
      provider: this.name,
      status: "unpaid",
      instructions: `Transfer ${params.currency} ${params.amountMinor} dengan berita acara ${params.orderNumber} dan unggah bukti transfer.`,
    };
  }
}

export class PayAtBranchProvider implements PaymentProvider {
  readonly name = "pay_at_branch" as const;

  initiatePayment(params: { orderNumber: string; amountMinor: number; currency: string }): PaymentInitiationResult {
    return {
      provider: this.name,
      status: "unpaid",
      instructions: `Bayar di kasir cabang saat pengambilan pesanan ${params.orderNumber}.`,
    };
  }
}

export function getPaymentProvider(method: PaymentMethod): PaymentProvider {
  return method === "pay_at_branch" ? new PayAtBranchProvider() : new ManualTransferProvider();
}

export function verifyWebhookSignature(
  payload: string,
  signatureHex: string,
  timestampMs: number,
  secret: string
): boolean {
  if (Math.abs(Date.now() - timestampMs) > 300_000) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${timestampMs}.${payload}`).digest();
  const signature = Buffer.from(signatureHex, "hex");
  if (signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(signature, expected);
}
