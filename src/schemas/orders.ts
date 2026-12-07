import { z } from "zod";

export const CheckoutInputSchema = z.object({
  fulfillmentBranchId: z.string().uuid(),
  fulfillmentMethod: z.enum(["delivery", "branch_pickup"]),
  paymentMethod: z.enum(["manual_transfer", "pay_at_branch"]).default("manual_transfer"),
  shippingAddress: z
    .object({
      recipientName: z.string().min(2),
      phone: z.string().min(8),
      street: z.string().min(5),
      city: z.string().min(2),
      postalCode: z.string().min(4),
    })
    .nullable()
    .optional(),
});

export const PaymentProofInputSchema = z.object({
  proofFileKey: z.string().min(1),
  note: z.string().max(300).optional(),
});

export const RxVerifyInputSchema = z.object({
  decision: z.enum(["approved", "needs_clarification", "rejected"]),
  notes: z.string().max(500).optional(),
});

export type CheckoutInput = z.infer<typeof CheckoutInputSchema>;
export type PaymentProofInput = z.infer<typeof PaymentProofInputSchema>;
export type RxVerifyInput = z.infer<typeof RxVerifyInputSchema>;
