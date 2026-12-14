import { randomBytes, randomInt } from "node:crypto";

const NAS_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const VOUCHER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

if (/[01OI]/.test(VOUCHER_ALPHABET)) {
  throw new Error("Voucher codes must not use 0, O, 1, or I.");
}

export function createNasIdentifier() {
  let code = "";
  for (let index = 0; index < 6; index += 1) {
    code += NAS_ALPHABET[randomInt(NAS_ALPHABET.length)];
  }
  return `BS-${code}`;
}

export function createRadiusSecret() {
  return randomBytes(24).toString("base64url");
}

export function createVoucherCode() {
  let code = "";
  for (let index = 0; index < 6; index += 1) {
    code += VOUCHER_ALPHABET[randomInt(VOUCHER_ALPHABET.length)];
  }
  return code;
}

export function createVoucherCodes(count: number) {
  const codes = new Set<string>();
  while (codes.size < count) {
    codes.add(createVoucherCode());
  }
  return [...codes];
}
