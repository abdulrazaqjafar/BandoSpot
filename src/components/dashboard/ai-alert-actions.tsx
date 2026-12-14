"use client";

import { useFormStatus } from "react-dom";
import { markAiAlertRead, runLiveDiagnostic } from "@/app/actions/ai-insights";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { messages } from "@/lib/i18n";

function PendingButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="secondary" disabled={pending}>
      {pending ? pendingLabel : label}
    </Button>
  );
}

export function AiAlertActions({
  fingerprint,
  siteId,
  kind,
  title,
  message,
  basis,
  deviceModel,
  macAddress,
  ipAddress,
  read,
}: {
  fingerprint: string;
  siteId: string;
  kind: "CAPACITY_WARNING" | "CLIENT_ISSUE";
  title: string;
  message: string;
  basis: string;
  deviceModel?: string;
  macAddress?: string;
  ipAddress?: string;
  read: boolean;
}) {
  const t = messages(useLocale()).ai;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {read ? (
        <span className="rounded-full bg-[#e7f5ef] px-3 py-1 text-xs font-semibold text-[#0c5a47]">{t.read}</span>
      ) : (
        <form action={markAiAlertRead}>
          <input type="hidden" name="fingerprint" value={fingerprint} />
          <input type="hidden" name="siteId" value={siteId} />
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="title" value={title} />
          <input type="hidden" name="message" value={message} />
          <input type="hidden" name="basis" value={basis} />
          <input type="hidden" name="deviceModel" value={deviceModel ?? ""} />
          <input type="hidden" name="macAddress" value={macAddress ?? ""} />
          <input type="hidden" name="ipAddress" value={ipAddress ?? ""} />
          <PendingButton label={t.markRead} pendingLabel={t.saving} />
        </form>
      )}
      <form action={runLiveDiagnostic}>
        <PendingButton label={t.run} pendingLabel={t.checking} />
      </form>
    </div>
  );
}
