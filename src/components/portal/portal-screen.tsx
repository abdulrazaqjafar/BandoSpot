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
  const [messageTone, setMessageTone] = useState<"info" | "error">("info");
  const [pending, setPending] = useState(false);
  const [login, setLogin] = useState<HotspotLogin | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const locale = useLocale();
  const copy = messages(locale).portal;

  const [savedRouter, setSavedRouter] = useState<RouterHints>(router);

  useEffect(() => {
    const key = `bandospot_router_${siteId}`;
    if (router.linkLogin || router.mac) {
      const merged: RouterHints = {
        mac: router.mac || "",
        ip: router.ip || "",
        linkLogin: router.linkLogin || "http://wifi.bandospot.net/login",
        chapId: router.chapId || "",
        chapChallenge: router.chapChallenge || "",
      };
      setSavedRouter(merged);
      try {
        sessionStorage.setItem(key, JSON.stringify(merged));
      } catch {}
    } else {
      try {
        const raw = sessionStorage.getItem(key);
        if (raw) {
          setSavedRouter(JSON.parse(raw) as RouterHints);
        } else {
          setSavedRouter((prev) => ({
            ...prev,
            linkLogin: prev.linkLogin || "http://wifi.bandospot.net/login",
          }));
        }
      } catch {}
    }
  }, [router, siteId]);

  useEffect(() => {
    if (!login) return;
    const connectNow = () => {
      if (formRef.current && login.action) {
        formRef.current.submit();
      } else if (login.redirectUrl) {
        window.location.assign(login.redirectUrl);
      }
    };
    const timer = window.setTimeout(connectNow, 250);
    const onVisible = () => {
      if (document.visibilityState === "visible") connectNow();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", connectNow);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", connectNow);
    };
  }, [login]);

  async function buy(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setPending(true);
    try {
      const response = await fetch(`/api/portal/${siteId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId, phone, ...savedRouter }),
      });
      const body = (await response.json()) as {
        error?: string;
        paymentId?: string;
        clientToken?: string;
      };
      if (!response.ok || !body.paymentId || !body.clientToken) {
        setMessageTone("error");
        setMessage(body.error ?? copy.payFailed);
        return;
      }
      setMessageTone("info");
      setMessage(copy.payStarted);
      const paid = await waitForPayment(body.paymentId, body.clientToken, copy);
      if (paid.login) {
        setMessageTone("info");
        setMessage(copy.payDoneNoLink(paid.code ?? paid.login.username));
        setLogin(paid.login);
      } else if (paid.code) {
        setMessageTone("info");
        setMessage(copy.payDoneNoLink(paid.code));
      } else {
        setMessageTone("error");
        setMessage(paid.error ?? copy.payFailed);
      }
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
        body: JSON.stringify({ code, ...savedRouter }),
      });
      const body = (await response.json()) as {
        error?: string;
        login?: HotspotLogin | null;
        code?: string;
      };
      if (!response.ok) {
        setMessageTone("error");
        setMessage(body.error ?? copy.voucherRejected);
        return;
      }
      if (body.login) {
        setLogin(body.login);
      } else {
        setMessageTone("info");
        setMessage(copy.voucherNoLink(body.code ?? ""));
      }
    } finally {
      setPending(false);
    }
  }

  const deviceLabel = [deviceModel, osName].filter(Boolean).join(" â€¢ ");

  return (
    <div className="min-h-dvh w-full bg-[#f4f1ea] px-3 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:flex sm:items-center sm:justify-center sm:px-6 sm:py-10">
      <main className="mx-auto flex w-full max-w-md flex-col gap-4 sm:max-w-lg sm:gap-5">
        <header className="panel px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#0f6e56]" />
              <p className="text-sm font-bold tracking-tight text-[#0f6e56]">BandoSpot</p>
            </div>
            <LanguageSwitch locale={locale} />
          </div>
          <h1 className="mt-3 break-words text-xl font-bold tracking-tight text-[#10231f] sm:text-2xl">
            {siteName}
          </h1>
          {deviceLabel ? (
            <p className="mt-1 truncate text-xs text-[#3e524c] sm:text-sm">{deviceLabel}</p>
          ) : null}
        </header>

        <div className="panel grid grid-cols-2 gap-1 p-1.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "buy"}
            className={`min-h-[44px] rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
              tab === "buy"
                ? "bg-[#0f6e56] text-white shadow-sm"
                : "text-[#10231f] hover:bg-[#10231f]/5"
            }`}
            onClick={() => {
              setTab("buy");
              setMessage("");
            }}
          >
            {copy.buy}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "voucher"}
            className={`min-h-[44px] rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
              tab === "voucher"
                ? "bg-[#0f6e56] text-white shadow-sm"
                : "text-[#10231f] hover:bg-[#10231f]/5"
            }`}
            onClick={() => {
              setTab("voucher");
              setMessage("");
            }}
          >
            {copy.voucher}
          </button>
        </div>

        {tab === "buy" ? (
          <form onSubmit={buy} className="panel flex flex-col gap-4 p-4 sm:p-6">
            {packages.length === 0 ? (
              <p className="rounded-xl bg-[#10231f]/5 px-4 py-3 text-sm text-[#243833]">
                {copy.noPackages}
              </p>
            ) : (
              <div
                className={`grid gap-2.5 ${
                  packages.length > 3 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
                }`}
              >
                {packages.map((item) => {
                  const selected = packageId === item.id;
                  return (
                    <label
                      key={item.id}
                      className={`flex min-h-[60px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-all active:scale-[0.99] ${
                        selected
                          ? "border-[#0f6e56] bg-[#e7f5ef] ring-1 ring-[#0f6e56]"
                          : "border-[#10231f]/12 bg-white/70 hover:border-[#0f6e56]/40"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            selected ? "border-[#0f6e56]" : "border-[#10231f]/30"
                          }`}
                        >
                          {selected ? (
                            <span className="h-2 w-2 rounded-full bg-[#0f6e56]" />
                          ) : null}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-[#10231f]">
                            {item.name}
                          </span>
                          <span className="block text-xs text-[#3e524c]">
                            {formatDuration(item.durationMins, locale)}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-bold tabular-nums text-[#0f6e56]">
                        {formatTzs(item.priceTzs)}
                      </span>
                      <input
                        type="radio"
                        name="packageId"
                        value={item.id}
                        checked={selected}
                        onChange={() => setPackageId(item.id)}
                        className="sr-only"
                      />
                    </label>
                  );
                })}
              </div>
            )}

            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#10231f]">
              <span>{copy.phone}</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712345678"
                className="h-12 w-full rounded-xl border border-[#10231f]/15 bg-white px-3.5 text-base tabular-nums text-[#10231f] outline-none transition-colors focus:border-[#0f6e56] focus:ring-2 focus:ring-[#0f6e56]/20"
                required
              />
            </label>

            <button
              type="submit"
              disabled={pending || packages.length === 0}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0f6e56] px-5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#0c5945] active:scale-[0.99] disabled:opacity-50"
            >
              {pending ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>{copy.waitingPay}</span>
                </>
              ) : (
                copy.pay
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={redeem} className="panel flex flex-col gap-4 p-4 sm:p-6">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#10231f]">
              <span>{copy.voucherCode}</span>
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                maxLength={6}
                placeholder="AB23CD"
                className="h-14 w-full rounded-xl border border-[#10231f]/15 bg-white px-3 text-center font-mono text-2xl font-bold tracking-[0.25em] text-[#10231f] outline-none transition-colors focus:border-[#0f6e56] focus:ring-2 focus:ring-[#0f6e56]/20 sm:tracking-[0.35em]"
                required
              />
            </label>
            <button
              type="submit"
              disabled={pending}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0f6e56] px-5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#0c5945] active:scale-[0.99] disabled:opacity-50"
            >
              {pending ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>{copy.checking}</span>
                </>
              ) : (
                copy.enter
              )}
            </button>
          </form>
        )}

        {message ? (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-2xl border px-4 py-3.5 text-sm leading-relaxed ${
              messageTone === "error"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-[#0f6e56]/25 bg-[#e7f5ef] text-[#10231f]"
            }`}
          >
            {message}
          </div>
        ) : null}

        {login ? (
          <form ref={formRef} method="post" action={login.action} className="text-center">
            <input type="hidden" name="username" value={login.username} />
            <input type="hidden" name="password" value={login.password} />
            {login.chapId ? <input type="hidden" name="chap-id" value={login.chapId} /> : null}
            {login.chapChallenge ? (
              <input type="hidden" name="chap-challenge" value={login.chapChallenge} />
            ) : null}
            <a href={login.redirectUrl} className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#0f6e56] px-5 text-sm font-semibold text-white shadow-sm">{copy.connectWifi}</a>
          </form>
        ) : null}
      </main>
    </div>
  );
}

async function waitForPayment(paymentId: string, clientToken: string, copy: Messages["portal"]) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, attempt < 10 ? 1500 : 3000));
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