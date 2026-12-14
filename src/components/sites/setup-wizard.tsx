"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { ui } from "@/lib/ui-copy";
import { MIKROTIK_HOTSPOT_PROFILE, MIKROTIK_TTL_COMMENT } from "@/lib/vendors/mikrotik";

export function SetupWizard({
  siteName,
  nasIdentifier,
  ttlProtection,
  radiusServerIp,
  script,
  loginHtml,
}: {
  siteName: string;
  nasIdentifier: string;
  ttlProtection: boolean;
  radiusServerIp: string;
  script: string;
  loginHtml: string;
}) {
  const [copied, setCopied] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const t = ui(useLocale()).forms;
  const placeholderRadius = radiusServerIp === "0.0.0.0";

  async function copyText(text: string, onDone: (val: boolean) => void) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    onDone(true);
    window.setTimeout(() => onDone(false), 2000);
  }

  function downloadLoginHtml() {
    const blob = new Blob([loginHtml], { type: "application/octet-stream" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "login.html";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();

    window.setTimeout(() => {
      link.remove();
      window.URL.revokeObjectURL(url);
    }, 1000);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/dashboard/sites" className="text-sm font-medium text-[#0f6e56]">
          {t.backToSites}
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10231f]">{t.setupTitle(siteName)}</h1>
        <p className="mt-1 text-sm text-[#243833]">{t.setupMeta(nasIdentifier, radiusServerIp, ttlProtection)}</p>
      </div>

      {placeholderRadius ? (
        <p className="rounded-xl bg-[#f8efe0] px-4 py-3 text-sm text-[#6b4a12]">{t.radiusPlaceholder}</p>
      ) : null}

      <section className="panel p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6e56]">{t.step(1)}</p>
        <h2 className="mt-1 text-lg font-semibold text-[#10231f]">{t.step1Title}</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-[#243833]">
          <li>{t.step1a}</li>
          <li>{t.step1b}</li>
          <li>{t.step1c}</li>
        </ol>
        <pre className="mt-4 max-h-80 overflow-auto rounded-xl bg-[#10231f] p-4 text-xs leading-5 text-[#f4f1ea]">
          {script}
        </pre>
        <Button type="button" className="mt-4" onClick={() => copyText(script, setCopied)}>
          {copied ? t.copied : t.copy}
        </Button>
      </section>

      <section className="panel p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6e56]">{t.step(2)}</p>
        <h2 className="mt-1 text-lg font-semibold text-[#10231f]">{t.step2Title}</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-[#243833]">
          <li>{t.step2a}</li>
          <li>{t.step2b}</li>
          <li>{t.step2c}</li>
        </ol>
        <p className="mt-3 text-sm text-[#243833]">{t.step2Note}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={downloadLoginHtml}>
            {t.downloadLogin}
          </Button>
          <Button type="button" variant="secondary" onClick={() => copyText(loginHtml, setCopiedHtml)}>
            {copiedHtml ? t.copied : "Copy login.html"}
          </Button>
        </div>
      </section>

      <section className="panel p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6e56]">{t.step(3)}</p>
        <h2 className="mt-1 text-lg font-semibold text-[#10231f]">{t.step3Title}</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#243833]">
          <li>{t.step3a(nasIdentifier, radiusServerIp)}</li>
          <li>{t.step3b(MIKROTIK_HOTSPOT_PROFILE)}</li>
          <li>{t.step3c}</li>
          <li>{ttlProtection ? t.step3dOn(MIKROTIK_TTL_COMMENT) : t.step3dOff}</li>
          <li>{t.step3e}</li>
        </ul>
      </section>
    </div>
  );
}
