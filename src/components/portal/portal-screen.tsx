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

const SEP = " \u00B7 ";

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
  const submittedActionRef = useRef<string | null>(null);
  const locale = useLocale();
  const copy = messages(locale).portal;

  const [savedRouter, setSavedRouter] = useState<RouterHints>(router);

  useEffect(() => {
    const key = "bandospot_router_" + siteId;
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
          setSavedRouter((prev) => prev);
        }
      } catch {}
    }
  }, [router, siteId]);

  useEffect(() => {
    if (!login) return;
    const key = `${login.action ?? ""}|${login.username}|${login.redirectUrl ?? ""}`;
    const connectNow = () => {
      if (submittedActionRef.current === key) return;
      if (formRef.current && login.action) {
        submittedActionRef.current = key;
        formRef.current.submit();
      } else if (login.redirectUrl) {
        submittedActionRef.current = key;
        window.location.assign(login.redirectUrl);
      }
    };
    const timer = window.setTimeout(connectNow, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [login]);

  async function buy(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setPending(true);
    try {
      const response = await fetch("/api/portal/" + siteId + "/payments", {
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
      const response = await fetch("/api/portal/" + siteId + "/voucher", {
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

  const selectedPkg = packages.find((p) => p.id === packageId) ?? packages[0] ?? null;
  const deviceLabel = [deviceModel, osName].filter(Boolean).join(SEP);

  return (
    <div className="min-h-dvh w-full bg-[#eef2f0] px-3.5 pt-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:flex sm:items-center sm:justify-center sm:px-6 sm:py-10">
      <main className="mx-auto flex w-full max-w-md flex-col gap-3.5 sm:max-w-[520px] sm:gap-4">
        {/* Executive Top Card */}
        <header className="overflow-hidden rounded-3xl border border-slate-900/10 bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.18)]">
          <div className="flex items-center justify-between gap-3 bg-[#0c2d26] px-5 py-3.5 text-white sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-white/15">
                <img
                  src="/images/bandospot-icon.png"
                  alt="BandoSpot"
                  className="h-6 w-6 object-contain"
                />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold tracking-tight text-white">
                  BandoSpot
                </p>
                <p className="truncate text-[11px] font-medium text-emerald-200/80">
                  BandoSpot Hotspot
                </p>
              </div>
            </div>
            <LanguageSwitch locale={locale} />
          </div>

          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#0f6e56] uppercase">
                Captive Gateway
              </p>
              <h1 className="mt-1 truncate text-2xl font-extrabold tracking-tight text-slate-950 sm:text-[26px]">
                {siteName}
              </h1>
              {deviceLabel ? (
                <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                  <span className="truncate">{deviceLabel}</span>
                </div>
              ) : null}
            </div>

            <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-emerald-600/20 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Ready
            </span>
          </div>
        </header>

        {/* Clean Pill Switcher */}
        <div
          className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-900/10 bg-white/85 p-1.5 shadow-sm backdrop-blur"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "buy"}
            className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-bold tracking-wide transition-all sm:text-sm ${
              tab === "buy"
                ? "bg-[#0f6e56] text-white shadow-[0_4px_12px_-2px_rgba(15,110,86,0.45)]"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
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
            className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-bold tracking-wide transition-all sm:text-sm ${
              tab === "voucher"
                ? "bg-[#0f6e56] text-white shadow-[0_4px_12px_-2px_rgba(15,110,86,0.45)]"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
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
          <form
            onSubmit={buy}
            className="flex flex-col gap-4 rounded-3xl border border-slate-900/10 bg-white p-5 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.16)] sm:p-6"
          >
            {packages.length === 0 ? (
              <p className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600">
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
                      className={`group relative flex min-h-[68px] cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 transition-all active:scale-[0.99] ${
                        selected
                          ? "border-[#0f6e56] bg-[#f0faf5] shadow-[0_0_0_1px_#0f6e56]"
                          : "border-slate-200/90 bg-slate-50/60 hover:border-emerald-700/40 hover:bg-white"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                            selected
                              ? "border-[#0f6e56] bg-[#0f6e56]"
                              : "border-slate-300 bg-white group-hover:border-slate-400"
                          }`}
                        >
                          {selected ? (
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          ) : null}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-slate-900">
                            {item.name}
                          </span>
                          <span className="mt-0.5 block text-xs font-medium text-slate-500">
                            {formatDuration(item.durationMins, locale)}
                          </span>
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-xl px-2.5 py-1.5 font-mono text-xs font-extrabold tabular-nums ${
                          selected
                            ? "bg-[#0f6e56] text-white"
                            : "bg-white text-slate-800 ring-1 ring-slate-200"
                        }`}
                      >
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

            {selectedPkg ? (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-2.5 text-xs">
                <span className="font-medium text-slate-500">
                  {selectedPkg.name}{SEP}{formatDuration(selectedPkg.durationMins, locale)}
                </span>
                <span className="font-mono text-sm font-extrabold text-slate-900">
                  {formatTzs(selectedPkg.priceTzs)}
                </span>
              </div>
            ) : null}

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                {copy.phone}
              </span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712 345 678"
                className="h-12 w-full rounded-2xl border border-slate-300 bg-slate-50/50 px-4 text-base font-semibold tabular-nums text-slate-900 outline-none transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-[#0f6e56] focus:bg-white focus:ring-4 focus:ring-[#0f6e56]/12"
                required
              />
            </label>

            <button
              type="submit"
              disabled={pending || packages.length === 0}
              className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0f6e56] px-5 text-sm font-bold tracking-wide text-white shadow-[0_10px_24px_-8px_rgba(15,110,86,0.55)] transition-all hover:bg-[#0b5844] active:scale-[0.99] disabled:opacity-50"
            >
              {pending ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>{copy.waitingPay}</span>
                </>
              ) : selectedPkg ? (
                copy.pay + SEP + formatTzs(selectedPkg.priceTzs)
              ) : (
                copy.pay
              )}
            </button>
          </form>
        ) : (
          <form
            onSubmit={redeem}
            className="flex flex-col gap-4 rounded-3xl border border-slate-900/10 bg-white p-5 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.16)] sm:p-6"
          >
            <label className="flex flex-col gap-2">
              <span className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                {copy.voucherCode}
              </span>
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                maxLength={6}
                placeholder="AB23CD"
                className="h-16 w-full rounded-2xl border border-slate-300 bg-slate-50/70 px-4 text-center font-mono text-2xl font-extrabold tracking-[0.28em] text-slate-900 uppercase outline-none transition-all placeholder:font-sans placeholder:text-lg placeholder:font-semibold placeholder:tracking-[0.2em] placeholder:text-slate-400 focus:border-[#0f6e56] focus:bg-white focus:ring-4 focus:ring-[#0f6e56]/12 sm:tracking-[0.38em]"
                required
              />
            </label>
            <button
              type="submit"
              disabled={pending}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0f6e56] px-5 text-sm font-bold tracking-wide text-white shadow-[0_10px_24px_-8px_rgba(15,110,86,0.55)] transition-all hover:bg-[#0b5844] active:scale-[0.99] disabled:opacity-50"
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
            className={`rounded-2xl border px-4 py-3.5 text-sm font-semibold leading-relaxed shadow-xs ${
              messageTone === "error"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-emerald-600/25 bg-emerald-50 text-emerald-950"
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
            <div className="flex flex-col gap-2">
              {login.action ? (
                <button
                  type="submit"
                  onClick={() => {
                    submittedActionRef.current = null;
                  }}
                  className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-[#0f6e56] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(15,110,86,0.55)]"
                >
                  {copy.connectWifi}
                </button>
              ) : null}
              {login.redirectUrl ? (
                <a
                  href={login.redirectUrl}
                  className="inline-flex h-11 w-full items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 text-xs font-bold text-slate-700"
                >
                  {login.action ? "Open direct login link" : copy.connectWifi}
                </a>
              ) : null}
            </div>
          </form>
        ) : null}

        <footer className="text-center text-[11px] font-medium text-slate-400">
          Powered by BandoSpot
        </footer>
      </main>
    </div>
  );
}

async function waitForPayment(paymentId: string, clientToken: string, copy: Messages["portal"]) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, attempt < 10 ? 1500 : 3000));
    const response = await fetch("/api/portal/payments/" + paymentId, {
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
