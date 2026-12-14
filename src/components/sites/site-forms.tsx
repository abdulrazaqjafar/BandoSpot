"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createSite, updateSite, type SiteActionState } from "@/app/actions/sites";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { ui } from "@/lib/ui-copy";
import { FieldError, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  const saving = ui(useLocale()).forms.saving;
  return (
    <Button type="submit" disabled={pending}>
      {pending ? saving : label}
    </Button>
  );
}

export function CreateSiteForm({ disabled }: { disabled: boolean }) {
  const t = ui(useLocale()).forms;
  const [state, action] = useActionState<SiteActionState, FormData>(createSite, {});

  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">{t.siteName}</Label>
          <Input id="name" name="name" placeholder="Kariakoo Hub" required disabled={disabled} />
          <FieldError errors={state.errors?.name} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="location">{t.location}</Label>
          <Input id="location" name="location" placeholder="Dar es Salaam" required disabled={disabled} />
          <FieldError errors={state.errors?.location} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="vendor">{t.vendor}</Label>
          <select
            id="vendor"
            name="vendor"
            defaultValue="MIKROTIK"
            disabled={disabled}
            className="h-11 rounded-xl border border-[#10231f]/15 bg-white px-3 text-sm"
          >
            <option value="MIKROTIK">MikroTik</option>
            <option value="OMADA" disabled>
              Omada — {t.comingSoon}
            </option>
            <option value="RUIJIE" disabled>
              Ruijie — {t.comingSoon}
            </option>
            <option value="UNIFI" disabled>
              UniFi — {t.comingSoon}
            </option>
          </select>
          <FieldError errors={state.errors?.vendor} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="routerModel">{t.routerModel}</Label>
          <Input id="routerModel" name="routerModel" placeholder="hAP ax3" required disabled={disabled} />
          <FieldError errors={state.errors?.routerModel} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="maxRecommendedUsers">{t.maxUsers}</Label>
          <Input
            id="maxRecommendedUsers"
            name="maxRecommendedUsers"
            type="number"
            min={1}
            defaultValue={50}
            required
            disabled={disabled}
          />
          <FieldError errors={state.errors?.maxRecommendedUsers} />
        </div>
        <label className="mt-7 flex items-center gap-2 text-sm text-[#10231f]">
          <input type="checkbox" name="ttlProtection" className="size-4 accent-[#0f6e56]" disabled={disabled} />
          {t.ttl}
        </label>
      </div>
      {state.message ? <p className="text-sm text-[#9b2c2c]">{state.message}</p> : null}
      {state.created ? (
        <div className="rounded-xl bg-[#e7f5ef] px-4 py-3 text-sm text-[#0c5a47]">
          <p className="font-semibold">{t.siteCreated}</p>
          <p className="mt-1 font-mono">{t.nas} {state.created.nasIdentifier}</p>
          <p className="font-mono break-all">{t.radiusSecret} {state.created.radiusSecret}</p>
        </div>
      ) : null}
      <div>
        <Submit label={t.createSite} />
      </div>
    </form>
  );
}

export function ManageSiteForm({
  siteId,
  maxRecommendedUsers,
  ttlProtection,
  disabled,
}: {
  siteId: string;
  maxRecommendedUsers: number;
  ttlProtection: boolean;
  disabled: boolean;
}) {
  const t = ui(useLocale()).forms;
  const [state, action] = useActionState<SiteActionState, FormData>(updateSite, {});

  return (
    <form action={action} className="mt-4 flex flex-wrap items-end gap-3">
      <input type="hidden" name="siteId" value={siteId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`users-${siteId}`}>{t.maxUsersShort}</Label>
        <Input
          id={`users-${siteId}`}
          name="maxRecommendedUsers"
          type="number"
          min={1}
          defaultValue={maxRecommendedUsers}
          className="w-28"
          disabled={disabled}
        />
      </div>
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="ttlProtection"
          defaultChecked={ttlProtection}
          className="size-4 accent-[#0f6e56]"
          disabled={disabled}
        />
        {t.ttl}
      </label>
      <Button type="submit" variant="secondary" disabled={disabled} className="mb-0.5">
        {t.save}
      </Button>
      {state.message ? <p className="mb-2 text-sm text-[#0c5a47]">{state.message}</p> : null}
    </form>
  );
}
