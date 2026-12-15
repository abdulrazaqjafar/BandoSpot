"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { startBillingPayment, type BillingState } from "@/app/actions/billing";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { messages } from "@/lib/i18n";
import { formatPlanPrice } from "@/lib/plans";
import { ui } from "@/lib/ui-copy";

type PlanCard = {
  id: string;
  name: string;
  summary: string;
  priceTzs: number;
  popular: boolean;
  features: readonly string[];
};

export function BillingCheckout({ plans }: { plans: PlanCard[] }) {
  const router = useRouter();
  const locale = useLocale();
  const t = messages(locale);
  const copy = ui(locale).actions;
  const [state, action, pending] = useActionState<BillingState, FormData>(startBillingPayment, {});
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!state.paymentId || !state.clientToken) return;
    let stopped = false;
    let attempts = 0;

    const watch = async () => {
      if (stopped) return;
      attempts += 1;
      const response = await fetch(`/api/billing/payments/${state.paymentId}`, {
        headers: { "x-payment-token": state.clientToken ?? "" },
      });
      const body = (await response.json()) as { status?: string; error?: string };
      if (stopped) return;
      if (body.status === "COMPLETED") {
        setNotice(copy.activeFor(state.planName ?? t.billing.title));
        router.refresh();
        return;
      }
      if (body.status === "FAILED" || body.error) {
        setNotice(copy.payFailed);
        return;
      }
      if (attempts >= 40) {
        setNotice(copy.payWaiting);
        return;
      }
      setNotice(copy.payPrompt);
      window.setTimeout(watch, attempts < 10 ? 1500 : 3000);
    };

    void watch();
    return () => {
      stopped = true;
    };
  }, [copy, router, state.clientToken, state.paymentId, state.planName, t.billing.title]);

  return (
    <form action={action} className="flex flex-col gap-6">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">{copy.planLegend}</legend>
        {plans.map((plan) => (
          <label
            key={plan.id}
            className={`relative flex cursor-pointer flex-col rounded-2xl border bg-white p-5 shadow-sm has-[:checked]:border-[#0f6e56] has-[:checked]:ring-2 has-[:checked]:ring-[#0f6e56]/30 ${
              plan.popular ? "border-[#0f6e56]" : "border-[#10231f]/10"
            }`}
          >
            <input className="sr-only" type="radio" name="plan" value={plan.id} required />
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-semibold text-[#10231f]">{plan.name}</h2>
              {plan.popular ? (
                <span className="rounded-full bg-[#e8a317] px-2.5 py-1 text-xs font-semibold text-[#10231f]">
                  {t.billing.popular}
                </span>
              ) : null}
            </div>
            <p className="mt-3 text-lg font-semibold text-[#0f6e56]">{formatPlanPrice(plan.priceTzs, locale)}</p>
            <p className="mt-1 text-sm font-medium text-[#10231f]">{plan.summary}</p>
            <ul className="mt-4 flex flex-col gap-2 text-sm text-[#10231f]">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#0f6e56]" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </label>
        ))}
      </fieldset>

      <div className="panel p-5">
        <h2 className="text-lg font-semibold text-[#10231f]">{t.billing.payTitle}</h2>
        <p className="mt-1 text-sm leading-6 text-[#3e524c]">{t.billing.payBody}</p>
        <div className="mt-4 flex max-w-sm flex-col gap-1.5">
          <Label htmlFor="billing-phone">{t.billing.phone}</Label>
          <Input id="billing-phone" name="phone" inputMode="tel" autoComplete="tel" placeholder="0712345678" required />
        </div>
        {state.message ? <p className="mt-3 text-sm font-medium text-[#9b2c2c]">{state.message}</p> : null}
        {notice ? <p className="mt-3 text-sm font-medium text-[#0c5a47]">{notice}</p> : null}
        <Button className="mt-4" type="submit" disabled={pending}>
          {pending ? t.billing.sending : t.billing.pay}
        </Button>
      </div>
    </form>
  );
}
