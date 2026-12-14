"use client";

import { useActionState } from "react";
import { savePayoutSettings, requestPayout, type WalletActionState } from "@/app/actions/wallet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: WalletActionState = {};

export function WalletClient({
  walletBalanceTzs,
  payoutMethod,
  payoutPhone,
  locale,
}: {
  walletBalanceTzs: number;
  payoutMethod: string | null;
  payoutPhone: string | null;
  locale: "sw" | "en";
}) {
  const [settingsState, settingsAction, settingsPending] = useActionState(savePayoutSettings, initialState);
  const [payoutState, payoutAction, payoutPending] = useActionState(requestPayout, initialState);
  const isSw = locale === "sw";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 1. Mipangilio ya Namba ya Kupokea Pesa */}
      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-[#10231f]">
          {isSw ? "1. Njia ya Kupokea Malipo (Payout Account)" : "1. Payout Destination"}
        </h2>
        <p className="mt-1 text-sm text-[#10231f]/70">
          {isSw
            ? "Weka namba ya simu au Lipa Namba ambapo pesa zako za mauzo ya mtandaoni zitatumwa."
            : "Set the mobile money number or Lipa Namba where your online voucher earnings will be sent."}
        </p>

        <form action={settingsAction} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#10231f]">
              {isSw ? "Mtandao / Njia" : "Network / Method"}
            </label>
            <select
              name="payoutMethod"
              defaultValue={payoutMethod ?? "M-PESA"}
              className="h-10 w-full rounded-lg border border-[#10231f]/20 bg-white px-3 text-sm text-[#10231f] focus:border-[#10231f] focus:outline-none"
            >
              <option value="M-PESA">Vodacom M-Pesa</option>
              <option value="TIGO_PESA">Mixx by Yas (Tigo Pesa)</option>
              <option value="AIRTEL_MONEY">Airtel Money</option>
              <option value="HALOPESA">Halopesa</option>
              <option value="LIPA_NAMBA">Lipa Namba (Merchant Till)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#10231f]">
              {isSw ? "Namba ya Simu au Lipa Namba" : "Phone Number or Lipa Namba"}
            </label>
            <Input
              name="payoutPhone"
              defaultValue={payoutPhone ?? ""}
              placeholder="0712345678"
              required
            />
          </div>

          {settingsState.error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{settingsState.error}</p>
          )}
          {settingsState.message && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{settingsState.message}</p>
          )}

          <Button type="submit" disabled={settingsPending} className="bg-[#10231f] text-white hover:bg-[#10231f]/90">
            {settingsPending
              ? isSw
                ? "Inahifadhi..."
                : "Saving..."
              : isSw
                ? "Hifadhi Taarifa za Malipo"
                : "Save Payout Details"}
          </Button>
        </form>
      </div>

      {/* 2. Omba Kutoa Pesa (Withdraw) */}
      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-[#10231f]">
          {isSw ? "2. Toa Pesa (Request Payout)" : "2. Request Withdrawal"}
        </h2>
        <p className="mt-1 text-sm text-[#10231f]/70">
          {isSw
            ? "Kiwango cha chini cha kutoa ni TZS 5,000. Malipo ya mtandaoni hukatwa 3% ya huduma."
            : "Minimum withdrawal is TZS 5,000. Online Snippe sales carry a 3% platform service fee."}
        </p>

        <form action={payoutAction} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#10231f]">
              {isSw ? "Kiasi (TZS)" : "Amount (TZS)"}
            </label>
            <Input
              name="amountTzs"
              type="number"
              min={5000}
              max={walletBalanceTzs}
              defaultValue={walletBalanceTzs >= 5000 ? walletBalanceTzs : undefined}
              placeholder="10000"
              disabled={walletBalanceTzs < 5000}
              required
            />
            <p className="mt-1 text-xs text-[#10231f]/60">
              {isSw
                ? `Salio linaloweza kutolewa: TZS ${walletBalanceTzs.toLocaleString()}`
                : `Available to withdraw: TZS ${walletBalanceTzs.toLocaleString()}`}
            </p>
          </div>

          {payoutState.error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{payoutState.error}</p>
          )}
          {payoutState.message && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{payoutState.message}</p>
          )}

          <Button
            type="submit"
            disabled={payoutPending || walletBalanceTzs < 5000 || !payoutPhone}
            className="bg-[#e8a317] font-semibold text-[#10231f] hover:bg-[#e8a317]/90"
          >
            {payoutPending
              ? isSw
                ? "Inatuma Ombi..."
                : "Submitting..."
              : isSw
                ? "Omba Kutoa Pesa Sasa"
                : "Withdraw Funds"}
          </Button>
        </form>
      </div>
    </div>
  );
}