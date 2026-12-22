"use client";

import { useActionState, useState } from "react";
import {
  savePaymentGatewayMode,
  savePayoutSettings,
  requestPayout,
  type WalletActionState,
} from "@/app/actions/wallet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { UiCopy } from "@/lib/ui-copy";

const initialState: WalletActionState = {};

export function WalletClient({
  paymentMode,
  hasCustomSnippeKey,
  hasCustomWebhookSecret,
  customWebhookUrl,
  walletBalanceTzs,
  pendingApprovalTzs,
  payoutMethod,
  payoutPhone,
  locale,
  labels,
}: {
  paymentMode: "PLATFORM" | "CUSTOM_SNIPPE";
  hasCustomSnippeKey: boolean;
  hasCustomWebhookSecret: boolean;
  customWebhookUrl: string;
  walletBalanceTzs: number;
  pendingApprovalTzs: number;
  payoutMethod: string | null;
  payoutPhone: string | null;
  locale: "sw" | "en";
  labels: UiCopy["wallet"];
}) {
  const [selectedMode, setSelectedMode] = useState<"PLATFORM" | "CUSTOM_SNIPPE">(paymentMode);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const [gatewayState, gatewayAction, gatewayPending] = useActionState(savePaymentGatewayMode, initialState);
  const [settingsState, settingsAction, settingsPending] = useActionState(savePayoutSettings, initialState);
  const [payoutState, payoutAction, payoutPending] = useActionState(requestPayout, initialState);
  const isSw = locale === "sw";

  async function copyWebhookUrl() {
    try {
      await navigator.clipboard.writeText(customWebhookUrl);
    } catch {
      // ignore
    }
    setCopiedWebhook(true);
    window.setTimeout(() => setCopiedWebhook(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* SEHEMU YA A: CHAGUO LA MFUMO WA KUPOKEA MALIPO (BANDOSPOT WALLET VS SNIPPE YAKO) */}
      <div className="panel p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#10231f] sm:text-lg">
              {isSw
                ? "Mfumo wa Kupokea Malipo ya Wateja (Payment Receiving Mode)"
                : "Customer Payment Receiving Mode"}
            </h2>
            <p className="mt-1 text-sm text-[#10231f]/70">
              {isSw
                ? "Chagua kama pesa za mauzo ya mtandaoni ziingie kwenye BandoSpot Wallet (na utoe kupitia Withdraw) au ziingie moja kwa moja kwenye akaunti yako binafsi ya Snippe."
                : "Choose whether online voucher payments settle into your BandoSpot Wallet for withdrawal or directly into your own Snippe merchant account."}
            </p>
          </div>
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
              paymentMode === "CUSTOM_SNIPPE"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-[#e8a317]/20 text-[#10231f]"
            }`}
          >
            {paymentMode === "CUSTOM_SNIPPE"
              ? isSw
                ? "Inatumia: Snippe Yako (Direct)"
                : "Active: Your Snippe Account"
              : isSw
                ? "Inatumia: BandoSpot Wallet"
                : "Active: BandoSpot Wallet"}
          </span>
        </div>

        <form action={gatewayAction} className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Chaguo 1: BandoSpot Wallet */}
            <label
              onClick={() => setSelectedMode("PLATFORM")}
              className={`cursor-pointer rounded-2xl border p-4 transition ${
                selectedMode === "PLATFORM"
                  ? "border-[#0f6e56] bg-[#0f6e56]/5 ring-1 ring-[#0f6e56]"
                  : "border-[#10231f]/15 bg-white hover:border-[#10231f]/30"
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="paymentMode"
                  value="PLATFORM"
                  checked={selectedMode === "PLATFORM"}
                  onChange={() => setSelectedMode("PLATFORM")}
                  className="mt-1 size-4 accent-[#0f6e56]"
                />
                <div>
                  <p className="font-semibold text-[#10231f]">
                    {isSw ? "1. Tumia BandoSpot Wallet (Rahisi)" : "1. Use BandoSpot Managed Wallet"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#10231f]/70">
                    {isSw
                      ? "Huna haja ya kuwa na akaunti ya Snippe. Wateja wanalipia kwa M-Pesa, Mixx, Airtel au Halopesa, salio linakusanyika hapa na unaomba Withdraw muda wowote (makato 3%)."
                      : "No Snippe account required. Customers pay via mobile money, earnings accumulate here, and you withdraw anytime (3% service fee)."}
                  </p>
                </div>
              </div>
            </label>

            {/* Chaguo 2: Akaunti Yako ya Snippe */}
            <label
              onClick={() => setSelectedMode("CUSTOM_SNIPPE")}
              className={`cursor-pointer rounded-2xl border p-4 transition ${
                selectedMode === "CUSTOM_SNIPPE"
                  ? "border-[#0f6e56] bg-[#0f6e56]/5 ring-1 ring-[#0f6e56]"
                  : "border-[#10231f]/15 bg-white hover:border-[#10231f]/30"
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="paymentMode"
                  value="CUSTOM_SNIPPE"
                  checked={selectedMode === "CUSTOM_SNIPPE"}
                  onChange={() => setSelectedMode("CUSTOM_SNIPPE")}
                  className="mt-1 size-4 accent-[#0f6e56]"
                />
                <div>
                  <p className="font-semibold text-[#10231f]">
                    {isSw ? "2. Tumia Akaunti Yangu ya Snippe (Direct)" : "2. Bring Your Own Snippe Account"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#10231f]/70">
                    {isSw
                      ? "Weka Snippe API Key yako. Pesa zote za wateja wako zinaingia moja kwa moja kwenye akaunti yako ya Snippe bila kupitia mfuko wa BandoSpot (0% makato ya BandoSpot)."
                      : "Enter your own Snippe API Key. All customer payments go directly into your Snippe merchant account (0% BandoSpot transaction fee)."}
                  </p>
                </div>
              </div>
            </label>
          </div>

          {selectedMode === "CUSTOM_SNIPPE" && (
            <div className="space-y-4 rounded-2xl border border-[#10231f]/12 bg-[#f9f8f4] p-4 sm:p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6e56]">
                  {isSw ? "Hatua ya 1: Weka Webhook URL Hii Kwenye Snippe Yako" : "Step 1: Add This Webhook URL in Snippe"}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="flex-1 overflow-x-auto rounded-xl border border-[#10231f]/15 bg-white px-3 py-2 text-xs text-[#10231f]">
                    {customWebhookUrl}
                  </code>
                  <Button type="button" variant="secondary" onClick={copyWebhookUrl} className="h-9 text-xs">
                    {copiedWebhook ? (isSw ? "Imenakiliwa!" : "Copied!") : isSw ? "Nakili URL" : "Copy URL"}
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#10231f]">
                    Snippe API Key {hasCustomSnippeKey ? (isSw ? "(Tayari imehifadhiwa)" : "(Saved)") : ""}
                  </label>
                  <Input
                    name="customSnippeApiKey"
                    type="password"
                    autoComplete="off"
                    placeholder={hasCustomSnippeKey ? "•••••••••••••••• (acha wazi kubakiza)" : "snp_live_..."}
                    className="h-11 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#10231f]">
                    Snippe Webhook Secret {hasCustomWebhookSecret ? (isSw ? "(Tayari imehifadhiwa)" : "(Saved)") : ""}
                  </label>
                  <Input
                    name="customSnippeWebhookSecret"
                    type="password"
                    autoComplete="off"
                    placeholder={hasCustomWebhookSecret ? "•••••••••••••••• (acha wazi kubakiza)" : "whsec_..."}
                    className="h-11 bg-white text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {gatewayState.error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{gatewayState.error}</p>
          )}
          {gatewayState.message && (
            <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">{gatewayState.message}</p>
          )}

          <Button
            type="submit"
            disabled={gatewayPending}
            className="h-11 rounded-xl bg-[#0f6e56] px-6 text-white hover:bg-[#0f6e56]/90"
          >
            {gatewayPending
              ? isSw
                ? "Inahifadhi..."
                : "Saving..."
              : isSw
                ? "Hifadhi Mfumo wa Malipo"
                : "Save Payment Mode"}
          </Button>
        </form>
      </div>

      {/* SEHEMU YA B: MIPANGILIO YA WITHDRAW & OMBI LA KUTOA PESA (KWA SALIO LA BANDOSPOT WALLET) */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="panel p-4 sm:p-6">
          <h2 className="text-base font-semibold text-[#10231f] sm:text-lg">
            {isSw ? "1. Njia ya Kupokea Malipo (Payout Account)" : "1. Payout Destination"}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#10231f]/70">
            {isSw
              ? "Weka namba ya simu au Lipa Namba ambapo pesa zako za BandoSpot Wallet zitatumwa."
              : "Set the mobile money number or Lipa Namba where your BandoSpot Wallet balance will be sent."}
          </p>

          <form action={settingsAction} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#10231f]">
                {isSw ? "Mtandao / Njia" : "Network / Method"}
              </label>
              <select
                name="payoutMethod"
                defaultValue={payoutMethod ?? "M-PESA"}
                className="h-11 w-full rounded-xl border border-[#10231f]/20 bg-white px-3 text-base text-[#10231f] focus:border-[#0f6e56] focus:outline-none sm:text-sm"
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
                inputMode="tel"
                autoComplete="tel"
                defaultValue={payoutPhone ?? ""}
                placeholder="0712345678"
                className="h-11 text-base tabular-nums sm:text-sm"
                required
              />
            </div>

            {settingsState.error && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{settingsState.error}</p>
            )}
            {settingsState.message && (
              <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">{settingsState.message}</p>
            )}

            <Button
              type="submit"
              disabled={settingsPending}
              className="h-11 w-full rounded-xl bg-[#10231f] text-white hover:bg-[#10231f]/90 sm:w-auto sm:px-5"
            >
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

        <div className="panel p-4 sm:p-6">
          <h2 className="text-base font-semibold text-[#10231f] sm:text-lg">
            {isSw ? "2. Toa Pesa (Request Payout)" : "2. Request Withdrawal"}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#10231f]/70">
            {isSw
              ? "Kiwango cha chini cha kutoa ni TZS 5,000. Malipo ya BandoSpot Wallet hukatwa 3% ya huduma."
              : "Minimum withdrawal is TZS 5,000. BandoSpot Wallet sales carry a 3% platform service fee."}
          </p>

          <form action={payoutAction} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#10231f]">
                {isSw ? "Kiasi (TZS)" : "Amount (TZS)"}
              </label>
              <Input
                name="amountTzs"
                type="number"
                inputMode="numeric"
                min={5000}
                max={walletBalanceTzs}
                defaultValue={walletBalanceTzs >= 5000 ? walletBalanceTzs : undefined}
                placeholder="10000"
                disabled={walletBalanceTzs < 5000}
                className="h-11 text-base tabular-nums sm:text-sm"
                required
              />
              <p className="mt-1.5 text-xs tabular-nums text-[#10231f]/65">
                {labels.availableToWithdraw(walletBalanceTzs.toLocaleString())}
              </p>
              {pendingApprovalTzs > 0 ? (
                <p className="mt-1 text-xs font-medium text-amber-800">
                  {labels.pendingPayoutBanner(pendingApprovalTzs.toLocaleString())}
                </p>
              ) : null}
            </div>

            {payoutState.error && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{payoutState.error}</p>
            )}
            {payoutState.message && (
              <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">{payoutState.message}</p>
            )}

            <Button
              type="submit"
              disabled={payoutPending || walletBalanceTzs < 5000 || !payoutPhone}
              className="h-11 w-full rounded-xl bg-[#e8a317] font-semibold text-[#10231f] hover:bg-[#e8a317]/90 sm:w-auto sm:px-5"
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
    </div>
  );
}