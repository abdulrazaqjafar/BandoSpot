"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LanguageSwitch } from "@/components/language-switch";
import { useLocale } from "@/components/locale-provider";
import type { HotspotLogin } from "@/lib/hotspot-login";
import { messages, type Messages } from "@/lib/i18n";
import { formatDuration, formatTzs } from "@/lib/packages";

type PackageChoice = {
  id: string;
  name: string;
  priceTzs: number;
  durationMins: number;
};

type RouterHints = {
  mac: string;
  ip: string;
  linkLogin: string;
  chapId: string;
  chapChallenge: string;
};

export function PortalScreen({
  siteId,
  siteName,
  deviceModel,
  osName,
  packages,
  router,
}: {
  siteId: string;
  siteName: string;
  deviceModel: string;
  osName: string;
  packages: PackageChoice[];
  router: RouterHints;
}) {
  const [tab, setTab] = useState<"buy" | "voucher">("buy");
  const [packageId, setPackageId] = useState(packages[0]?.id ?? "");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [login, setLogin] = useState<HotspotLogin | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const locale = useLocale();
  const copy = messages(locale).portal;

  useEffect(() => {
    if (login) formRef.current?.submit();
  }, [login]);

  async function buy(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setPending(true);
    try {
      const response = await fetch(`/api/portal/${siteId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId, phone, ...router }),
      });
      const body = (await response.json()) as { error?: string; paymentId?: string; clientToken?: string };
      if (!response.ok || !body.paymentId || !body.clientToken) {
        setMessage(body.error ?? copy.payFailed);
        return;
      }
      setMessage(copy.payStarted);
      const paid = await waitForPayment(body.paymentId, body.clientToken, copy);
      if (paid.login) setLogin(paid.login);
      else if (paid.code) setMessage(copy.payDoneNoLink(paid.code));
      else setMessage(paid.error ?? copy.payFailed);
    } finally {
      setPending(false);
    }
  }

  async function redeem(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setPending(true);
    try {
      const response = await fetch(`/api/portal/${siteId}/voucher`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, ...router }),
      });
      const body = (await response.json()) as { error?: string; login?: HotspotLogin | null; code?: string };
      if (!response.ok) {
        setMessage(body.error ?? copy.voucherRejected);
        return;
      }
      if (body.login) setLogin(body.login);
      else setMessage(copy.voucherNoLink(body.code ?? ""));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col gap-5 bg-[#f4f1ea] px-4 py-6">
      <header className="panel px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold tracking-tight text-[#0f6e56]">BandoSpot</p>
          <LanguageSwitch locale={locale} />
        </div>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#10231f]">{siteName}</h1>
        <p className="mt-1 text-sm text-[#3e524c]">
          {deviceModel} · {osName}
        </p>
      </header>

      <div className="panel grid grid-cols-2 p-1">
        <button
          type="button"
          className={`rounded-full px-3 py-2 text-sm font-semibold ${tab === "buy" ? "bg-[#0f6e56] text-white" : "text-[#10231f]"}`}
          onClick={() => setTab("buy")}
        >
          {copy.buy}
        </button>
        <button
          type="button"
          className={`rounded-full px-3 py-2 text-sm font-semibold ${tab === "voucher" ? "bg-[#0f6e56] text-white" : "text-[#10231f]"}`}
          onClick={() => setTab("voucher")}
        >
          {copy.voucher}
        </button>
      </div>

      {tab === "buy" ? (
        <form onSubmit={buy} className="flex flex-col gap-3 panel p-4">
          {packages.length === 0 ? (
            <p className="text-sm text-[#243833]">{copy.noPackages}</p>
          ) : (
            packages.map((item) => (
              <label
                key={item.id}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#10231f]/10 px-3 py-3 has-[:checked]:border-[#0f6e56] has-[:checked]:bg-[#e7f5ef]"
              >
                <span>
                  <span className="block text-sm font-semibold text-[#10231f]">{item.name}</span>
                  <span className="block text-xs text-[#3e524c]">{formatDuration(item.durationMins, locale)}</span>
                </span>
                <span className="text-sm font-semibold text-[#0f6e56]">{formatTzs(item.priceTzs)}</span>
                <input
                  type="radio"
                  name="packageId"
                  value={item.id}
                  checked={packageId === item.id}
                  onChange={() => setPackageId(item.id)}
                  className="sr-only"
                />
              </label>
            ))
          )}
          <label className="flex flex-col gap-1.5 text-sm font-medium text-[#10231f]">
            {copy.phone}
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              inputMode="tel"
              autoComplete="tel"
              placeholder="0712345678"
              className="h-12 rounded-xl border border-[#10231f]/15 px-3 text-base"
              required
            />
          </label>
          <button
            type="submit"
            disabled={pending || packages.length === 0}
            className="h-12 rounded-full bg-[#0f6e56] text-sm font-semibold text-white disabled:opacity-50"
          >
            {pending ? copy.waitingPay : copy.pay}
          </button>
        </form>
      ) : (
        <form onSubmit={redeem} className="flex flex-col gap-3 panel p-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-[#10231f]">
            {copy.voucherCode}
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              autoCapitalize="characters"
              maxLength={6}
              placeholder="AB23CD"
              className="h-12 rounded-xl border border-[#10231f]/15 px-3 text-center font-mono text-2xl tracking-[0.3em]"
              required
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="h-12 rounded-full bg-[#0f6e56] text-sm font-semibold text-white disabled:opacity-50"
          >
            {pending ? copy.checking : copy.enter}
          </button>
        </form>
      )}

      {message ? <p className="text-sm text-[#10231f]">{message}</p> : null}

      {login ? (
        <form ref={formRef} method="post" action={login.action}>
          <input type="hidden" name="username" value={login.username} />
          <input type="hidden" name="password" value={login.password} />
          {login.chapId ? <input type="hidden" name="chap-id" value={login.chapId} /> : null}
          {login.chapChallenge ? <input type="hidden" name="chap-challenge" value={login.chapChallenge} /> : null}
          <button type="submit" className="text-sm font-semibold text-[#0f6e56]">
            {copy.connectWifi}
          </button>
        </form>
      ) : null}
    </main>
  );
}

async function waitForPayment(paymentId: string, clientToken: string, copy: Messages["portal"]) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const response = await fetch(`/api/portal/payments/${paymentId}`, {
      headers: { "x-payment-token": clientToken },
    });
    const body = (await response.json()) as {
      status?: string;
      error?: string;
      login?: HotspotLogin | null;
      code?: string;
    };
    if (body.status === "COMPLETED") return { login: body.login ?? null, code: body.code };
    if (body.status === "FAILED" || body.error) return { error: body.error ?? copy.payFailed };
  }
  return { error: copy.payTimeout };
}
