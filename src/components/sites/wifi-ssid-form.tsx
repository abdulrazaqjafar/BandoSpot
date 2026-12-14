"use client";

import { useActionState } from "react";
import { updateSiteWifiSsids, type SiteActionState } from "@/app/actions/sites";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: SiteActionState = {};

export function WifiSsidForm({
  siteId,
  defaultSsid24,
  defaultSsid5,
  locale,
}: {
  siteId: string;
  defaultSsid24: string;
  defaultSsid5: string;
  locale: "sw" | "en";
}) {
  const [state, action, pending] = useActionState(updateSiteWifiSsids, initialState);
  const isSw = locale === "sw";

  return (
    <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6 shadow-xs">
      <h2 className="text-lg font-semibold text-[#10231f]">
        {isSw ? "Hatua ya 0: Weka Majina ya Wi-Fi (2.4GHz & 5GHz)" : "Step 0: Set Wi-Fi Names (2.4GHz & 5GHz)"}
      </h2>
      <p className="mt-1 text-sm text-[#10231f]/70">
        {isSw
          ? "Andika majina ya Wi-Fi ambayo wateja wataona kwenye simu zao. Kama router yako ina 2.4GHz pekee, script itatumia jina la 2.4GHz na kupuuza 5GHz bila error."
          : "Enter the Wi-Fi names clients will see on their phones. Single-band routers automatically use 2.4GHz and safely skip 5GHz."}
      </p>

      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="siteId" value={siteId} />

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#10231f]">
            {isSw ? "Jina la Wi-Fi 2.4GHz (Kawaida / Masafa Marefu)" : "2.4GHz Wi-Fi Name (Standard / Long Range)"}
          </label>
          <Input
            name="wifiSsid24"
            defaultValue={defaultSsid24}
            placeholder="BandoSpot-2.4G"
            maxLength={32}
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#10231f]">
            {isSw ? "Jina la Wi-Fi 5GHz (Kasi Kubwa — Hiari)" : "5GHz Wi-Fi Name (High Speed — Optional)"}
          </label>
          <Input
            name="wifiSsid5"
            defaultValue={defaultSsid5}
            placeholder="BandoSpot-5G"
            maxLength={32}
          />
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
          {state.message ? (
            <p className="text-sm font-medium text-emerald-700">{state.message}</p>
          ) : (
            <span className="text-xs text-[#10231f]/60">
              {isSw
                ? "Wi-Fi itawekwa bila password (Open) ili Captive Portal ifunguke yenyewe."
                : "Wi-Fi is configured as Open so the Captive Portal pops up automatically."}
            </span>
          )}

          <Button type="submit" disabled={pending} className="bg-[#10231f] text-white hover:bg-[#10231f]/90">
            {pending
              ? isSw
                ? "Inahifadhi..."
                : "Saving..."
              : isSw
                ? "Hifadhi Majina & Sasisha Script"
                : "Save Names & Update Script"}
          </Button>
        </div>
      </form>
    </div>
  );
}