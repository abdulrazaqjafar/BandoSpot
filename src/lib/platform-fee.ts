import { PaymentMode } from "@prisma/client";

const PLATFORM_FEE_RATE = 0.03;

export function platformFeeTzs(amountTzs: number, paymentMode: PaymentMode = PaymentMode.PLATFORM) {
  if (paymentMode === PaymentMode.CUSTOM_SNIPPE) return 0;
  return Math.round(amountTzs * PLATFORM_FEE_RATE);
}

export function ownerNetTzs(amountTzs: number, paymentMode: PaymentMode) {
  return Math.max(0, amountTzs - platformFeeTzs(amountTzs, paymentMode));
}