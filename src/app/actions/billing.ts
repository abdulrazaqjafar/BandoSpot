"use server";

import { SubscriptionPlan } from "@prisma/client";
import { requireOwner } from "@/lib/auth";
import { startSaasSubscription } from "@/lib/fulfillment";
import { getLocale } from "@/lib/locale";
import { localize } from "@/lib/phrases";
import { planById } from "@/lib/plans";
import { ui } from "@/lib/ui-copy";

export type BillingState = {
  message?: string;
  paymentId?: string;
  clientToken?: string;
  planName?: string;
};

export async function startBillingPayment(_state: BillingState, formData: FormData): Promise<BillingState> {
  const user = await requireOwner();
  const locale = await getLocale();
  const plan = planById(String(formData.get("plan") ?? ""));
  if (!plan) return { message: ui(locale).actions.choosePlan };

  const result = await startSaasSubscription({
    organizationId: user.organizationId,
    phone: String(formData.get("phone") ?? ""),
    amountTzs: plan.priceTzs,
    plan: plan.id as SubscriptionPlan,
  });
  if ("error" in result) return { message: localize(locale, result.error) };
  return { paymentId: result.paymentId, clientToken: result.clientToken, planName: plan.name };
}
