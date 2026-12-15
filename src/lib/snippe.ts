import { createHmac, timingSafeEqual } from "node:crypto";

const API_BASE = "https://api.snippe.sh";

export type SnippePurpose = "VOUCHER_PURCHASE" | "SAAS_SUBSCRIPTION";

export class SnippeError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export type SnippePushInput = {
  purpose: SnippePurpose;
  amountTzs: number;
  phone: string;
  idempotencyKey: string;
  metadata: Record<string, string>;
  customer: { firstname: string; lastname: string; email: string };
  webhookUrl: string;
};

export type SnippePaymentResult = {
  reference: string;
  status: string;
  amountTzs: number | null;
};

type MoneyAmount = { value?: number; currency?: string } | number;

type SnippeEnvelope = {
  status?: string;
  message?: string;
  data?: {
    reference?: string;
    status?: string;
    amount?: MoneyAmount;
  };
};

function readAmount(amount: MoneyAmount | undefined) {
  if (typeof amount === "number") return amount;
  if (amount && typeof amount.value === "number") return amount.value;
  return null;
}

/**
 * Normalizes Tanzanian mobile numbers across all 4 MNOs:
 * - Mixx by Yas (Tigo Pesa): 071, 065, 067
 * - Vodacom M-Pesa: 074, 075, 076
 * - Airtel Money: 068, 069, 078
 * - Halotel Halopesa: 061, 062
 */
export function normalizeTzPhone(input: string) {
  const digits = input.replace(/\D/g, "");
  if (/^0[67]\d{8}$/.test(digits)) return `255${digits.slice(1)}`;
  if (/^255[67]\d{8}$/.test(digits)) return digits;
  return null;
}

export function snippeWebhookUrl() {
  const base = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    process.env.NEXTAUTH_URL ||
    "https://bandospot.net"
  )
    .trim()
    .replace(/\/+$/, "");
  return `${base}/api/webhooks/snippe`;
}

function apiKey() {
  const key = process.env.SNIPPE_API_KEY?.trim();
  if (!key) throw new SnippeError("SNIPPE_API_KEY is not set.", 500);
  return key;
}

async function snippeFetch(path: string, init?: RequestInit) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const body = (await response.json().catch(() => null)) as SnippeEnvelope | null;
  if (!response.ok || !body?.data?.reference) {
    throw new SnippeError(body?.message || (response.status >= 502 ? "Mtandao wa malipo (Snippe) umechelewa kujibu. Jaribu tena baada ya muda mfupi." : "Snippe could not complete that request."), response.status || 502);
  }
  return {
    reference: body.data.reference,
    status: body.data.status ?? "pending",
    amountTzs: readAmount(body.data.amount),
  } satisfies SnippePaymentResult;
}

export async function createMobileMoneyPush(input: SnippePushInput) {
  if (!Number.isInteger(input.amountTzs) || input.amountTzs < 500) {
    throw new SnippeError("Snippe payments must be at least 500 TZS.", 400);
  }
  const normalizedPhone = normalizeTzPhone(input.phone);
  if (!normalizedPhone) {
    throw new SnippeError("Invalid Tanzanian mobile number (use Mixx by Yas, M-Pesa, Airtel Money, or Halopesa).", 400);
  }
  return snippeFetch("/v1/payments", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": input.idempotencyKey.slice(0, 30),
    },
    body: JSON.stringify({
      payment_type: "mobile",
      details: { amount: input.amountTzs, currency: "TZS" },
      phone_number: normalizedPhone,
      customer: input.customer,
      webhook_url: input.webhookUrl,
      metadata: { ...input.metadata, purpose: input.purpose },
    }),
  });
}

export async function getMobileMoneyPayment(reference: string) {
  return snippeFetch(`/v1/payments/${encodeURIComponent(reference)}`);
}

export type SnippeWebhookEvent = {
  id?: string;
  type?: string;
  data?: {
    reference?: string;
    status?: string;
    amount?: { value?: number; currency?: string } | number;
    metadata?: { purpose?: string };
  };
};

export function verifySnippeWebhook(input: {
  rawBody: string;
  signature: string | null;
  timestamp: string | null;
  signingKey: string;
  toleranceSeconds?: number;
}) {
  const tolerance = input.toleranceSeconds ?? 300;
  if (!input.signature || !input.timestamp) {
    throw new SnippeError("Missing webhook signature.", 400);
  }
  if (!input.signingKey) {
    throw new SnippeError("SNIPPE_WEBHOOK_SECRET is not set.", 500);
  }
  const eventTime = Number.parseInt(input.timestamp, 10);
  if (!Number.isFinite(eventTime)) {
    throw new SnippeError("Malformed webhook timestamp.", 400);
  }
  const age = Math.floor(Date.now() / 1000) - eventTime;
  if (age > tolerance || age < -tolerance) {
    throw new SnippeError("Webhook timestamp is outside the allowed window.", 400);
  }

  const cleanSignature = input.signature.trim().replace(/^sha256=/i, "");
  const expected = createHmac("sha256", input.signingKey)
    .update(`${input.timestamp}.${input.rawBody}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(cleanSignature, "utf8");
  if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
    throw new SnippeError("Invalid webhook signature.", 400);
  }

  try {
    return JSON.parse(input.rawBody) as SnippeWebhookEvent;
  } catch {
    throw new SnippeError("Webhook body is not valid JSON.", 400);
  }
}

export function webhookAmountTzs(event: SnippeWebhookEvent) {
  const amount = event.data?.amount;
  if (typeof amount === "number") return amount;
  if (amount && typeof amount.value === "number") {
    if (amount.currency && amount.currency !== "TZS") return null;
    return amount.value;
  }
  return null;
}