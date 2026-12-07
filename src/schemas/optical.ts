import { z } from "zod";

export const EyeRxSchema = z.object({
  sph: z.number().min(-20).max(20).nullable().optional(),
  cyl: z.number().min(-8).max(8).nullable().optional(),
  axis: z.number().int().min(1).max(180).nullable().optional(),
  add: z.number().min(0.75).max(3.5).nullable().optional(),
});

export const PrescriptionInputSchema = z.object({
  label: z.string().min(1).max(120),
  rxCategory: z.enum(["eyeglasses", "contact_lens"]).default("eyeglasses"),
  pdType: z.enum(["single", "dual"]).default("single"),
  singlePd: z.number().min(48).max(80).nullable().optional(),
  odPd: z.number().min(24).max(40).nullable().optional(),
  osPd: z.number().min(24).max(40).nullable().optional(),
  od: EyeRxSchema,
  os: EyeRxSchema,
  documentKey: z.string().min(1).nullable().optional(),
  issuedAt: z.string().date().nullable().optional(),
  expiresAt: z.string().date().nullable().optional(),
});

export const ValidateConfigurationSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid(),
  lensPackageId: z.string().uuid().nullable().optional(),
  coatingIds: z.array(z.string().uuid()).default([]),
  rx: PrescriptionInputSchema.nullable().optional(),
});

export type PrescriptionInput = z.infer<typeof PrescriptionInputSchema>;
export type ValidateConfigurationInput = z.infer<typeof ValidateConfigurationSchema>;
