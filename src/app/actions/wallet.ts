"use server";

import { PaymentMode } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { normalizeTzPhone } from "@/lib/snippe";

const ALLOWED_METHODS = ["M-PESA", "TIGO_PESA", "AIRTEL_MONEY", "HALOPESA", "LIPA_NAMBA"] as const;
const MIN_PAYOUT_TZS = 5_000;

export type WalletActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
};

export async function savePaymentGatewayMode(
  _prevState: WalletActionState,
  formData: FormData,
): Promise<WalletActionState> {
  const user = await requireOwner();
  const modeRaw = String(formData.get("paymentMode") ?? "").trim().toUpperCase();
  const apiKeyInput = String(formData.get("customSnippeApiKey") ?? "").trim();
  const webhookSecretInput = String(formData.get("customSnippeWebhookSecret") ?? "").trim();

  if (modeRaw !== "PLATFORM" && modeRaw !== "CUSTOM_SNIPPE") {
    return { error: "Chagua mfumo sahihi wa kupokea malipo." };
  }

  if (modeRaw === "PLATFORM") {
    await prisma.organization.update({
      where: { id: user.organizationId },
      data: { paymentMode: PaymentMode.PLATFORM },
    });
    revalidatePath("/dashboard/wallet");
    return {
      ok: true,
      message: "Umechagua BandoSpot Wallet. Mapato yataingia kwenye pochi yako na unaweza kuomba Withdraw muda wowote.",
    };
  }

  const existing = await prisma.organization.findUnique({
    where: { id: user.organizationId },
    select: { customSnippeApiKey: true, customSnippeWebhookSecret: true },
  });

  const hasExistingKey = Boolean(decryptSecret(existing?.customSnippeApiKey));
  const hasExistingSecret = Boolean(decryptSecret(existing?.customSnippeWebhookSecret));

  if (!apiKeyInput && !hasExistingKey) {
    return { error: "Weka Snippe API Key yako ili kutumia akaunti yako ya Snippe." };
  }
  if (!webhookSecretInput && !hasExistingSecret) {
    return { error: "Weka Snippe Webhook Secret yako ili malipo yathibitishwe otomatiki." };
  }

  await prisma.organization.update({
    where: { id: user.organizationId },
    data: {
      paymentMode: PaymentMode.CUSTOM_SNIPPE,
      ...(apiKeyInput ? { customSnippeApiKey: encryptSecret(apiKeyInput) } : {}),
      ...(webhookSecretInput ? { customSnippeWebhookSecret: encryptSecret(webhookSecretInput) } : {}),
    },
  });

  revalidatePath("/dashboard/wallet");
  return {
    ok: true,
    message: "Akaunti yako ya Snippe imewashwa! Malipo ya wateja sasa yataingia moja kwa moja kwenye akaunti yako ya Snippe.",
  };
}

export async function savePayoutSettings(
  _prevState: WalletActionState,
  formData: FormData,
): Promise<WalletActionState> {
  const user = await requireOwner();
  const payoutMethod = String(formData.get("payoutMethod") ?? "").trim().toUpperCase();
  const rawPhone = String(formData.get("payoutPhone") ?? "").trim();

  if (!ALLOWED_METHODS.includes(payoutMethod as (typeof ALLOWED_METHODS)[number])) {
    return { error: "Chagua njia sahihi ya kupokea malipo (M-Pesa, Tigo Pesa, Airtel Money, Halopesa, au Lipa Namba)." };
  }

  const normalized = payoutMethod === "LIPA_NAMBA" ? rawPhone.replace(/\s+/g, "") : normalizeTzPhone(rawPhone);
  if (!normalized || normalized.length < 5 || normalized.length > 20) {
    return { error: "Weka namba sahihi ya simu ya Tanzania (07XX/06XX) au Lipa Namba." };
  }

  await prisma.organization.update({
    where: { id: user.organizationId },
    data: { payoutMethod, payoutPhone: normalized },
  });

  revalidatePath("/dashboard/wallet");
  return { ok: true, message: "Taarifa za malipo zimehifadhiwa." };
}

export async function requestPayout(
  _prevState: WalletActionState,
  formData: FormData,
): Promise<WalletActionState> {
  const user = await requireOwner();
  const amountTzs = Math.floor(Number(formData.get("amountTzs") ?? 0));

  if (!Number.isFinite(amountTzs) || amountTzs < MIN_PAYOUT_TZS) {
    return { error: `Kiwango cha chini cha kutoa pesa ni TZS ${MIN_PAYOUT_TZS.toLocaleString()}.` };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const org = await tx.organization.findUnique({
        where: { id: user.organizationId },
        select: {
          walletBalanceTzs: true,
          payoutMethod: true,
          payoutPhone: true,
        },
      });

      if (!org) throw new Error("Kampuni haipatikani.");
      if (!org.payoutMethod || !org.payoutPhone) {
        throw new Error("Hifadhi kwanza njia na namba ya kupokea pesa kabla ya kuomba kutoa.");
      }
      if (org.walletBalanceTzs < amountTzs) {
        throw new Error("Salio lako halitoshi kwa kiasi ulichoomba.");
      }

      const deducted = await tx.organization.updateMany({
        where: {
          id: user.organizationId,
          walletBalanceTzs: { gte: amountTzs },
        },
        data: {
          walletBalanceTzs: { decrement: amountTzs },
        },
      });
      if (deducted.count !== 1) {
        throw new Error("Salio halitoshi. Jaribu tena.");
      }

      await tx.payoutRequest.create({
        data: {
          organizationId: user.organizationId,
          amountTzs,
          payoutMethod: org.payoutMethod,
          payoutPhone: org.payoutPhone,
        },
      });
    });

    revalidatePath("/dashboard/wallet");
    return { ok: true, message: "Ombi lako la kutoa pesa limetumwa! Utapokea malipo yako hivi punde." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Imeshindikana kutuma ombi la kutoa pesa.",
    };
  }
}