import { z } from "zod";

export const registerSchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(2, { error: "Organization name must be at least 2 characters." })
    .max(80),
  name: z
    .string()
    .trim()
    .min(2, { error: "Your name must be at least 2 characters." })
    .max(80),
  email: z.email({ error: "Enter a valid email." }).trim(),
  password: z
    .string()
    .min(8, { error: "Password must be at least 8 characters." })
    .max(72),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, { error: "Enter your current password." }),
  newPassword: z
    .string()
    .min(8, { error: "Password must be at least 8 characters." })
    .max(72),
});

export const resetCashierPasswordSchema = z.object({
  cashierId: z.string().min(1),
  newPassword: z
    .string()
    .min(8, { error: "Password must be at least 8 characters." })
    .max(72),
});

export const removeCashierSchema = z.object({
  cashierId: z.string().min(1),
});

export const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email." }).trim(),
  password: z.string().min(1, { error: "Enter your password." }),
});

export const createSiteSchema = z.object({
  name: z.string().trim().min(2, { error: "Site name is required." }).max(80),
  location: z
    .string()
    .trim()
    .min(2, { error: "Location is required." })
    .max(120),
  vendor: z.literal("MIKROTIK", {
    error: "Only MikroTik is available. Other vendors are coming soon.",
  }),
  routerModel: z
    .string()
    .trim()
    .min(2, { error: "Router model is required." })
    .max(80),
  maxRecommendedUsers: z.coerce
    .number()
    .int()
    .min(1, { error: "Enter at least 1 recommended user." })
    .max(10000),
  ttlProtection: z.boolean(),
});

export const updateSiteSchema = z.object({
  siteId: z.string().min(1),
  maxRecommendedUsers: z.coerce.number().int().min(1).max(10000),
  ttlProtection: z.boolean(),
});

const speedRate = z
  .string()
  .trim()
  .regex(/^\d+(\.\d+)?[kKmMgG]?$/, { error: "Use a rate such as 2M or 512k." });

export const createPackageSchema = z.object({
  siteId: z.string().min(1, { error: "Choose a site." }),
  name: z.string().trim().min(2, { error: "Package name is required." }).max(40),
  priceTzs: z.coerce
    .number()
    .int()
    .min(100, { error: "Enter a price of at least 100 TZS." })
    .max(1_000_000),
  durationMins: z.coerce
    .number()
    .int()
    .min(5, { error: "Duration must be at least 5 minutes." })
    .max(60 * 24 * 366),
  uploadSpeed: speedRate,
  downloadSpeed: speedRate,
  maxDevices: z.coerce.number().int().min(1).max(20),
});

export const deletePackageSchema = z.object({
  packageId: z.string().min(1),
});

export const generateVouchersSchema = z.object({
  packageId: z.string().min(1, { error: "Choose a package." }),
  quantity: z.coerce
    .number({ error: "Enter between 1 and 100 vouchers." })
    .int({ error: "Enter between 1 and 100 vouchers." })
    .min(1, { error: "Enter between 1 and 100 vouchers." })
    .max(100, { error: "Enter between 1 and 100 vouchers." }),
});

export const createCashierSchema = z.object({
  name: z.string().trim().min(2, { error: "Name is required." }).max(80),
  email: z.email({ error: "Enter a valid email." }).trim(),
  password: z
    .string()
    .min(8, { error: "Password must be at least 8 characters." })
    .max(72),
  assignedSiteId: z.string().min(1, { error: "Choose a site." }),
});

export type FieldErrors = Record<string, string[] | undefined>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  return error.flatten().fieldErrors;
}
