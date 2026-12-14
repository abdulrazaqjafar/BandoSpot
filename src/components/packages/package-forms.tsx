"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createPackage, deletePackage, type PackageActionState } from "@/app/actions/packages";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { ui } from "@/lib/ui-copy";
import { FieldError, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatDuration, formatTzs, PACKAGE_PRESETS } from "@/lib/packages";

const selectClass = "h-11 rounded-xl border border-[#10231f]/15 bg-white px-3 text-sm";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  const saving = ui(useLocale()).forms.saving;
  return (
    <Button type="submit" disabled={pending}>
      {pending ? saving : label}
    </Button>
  );
}

function PendingHint() {
  const { pending } = useFormStatus();
  const saving = ui(useLocale()).forms.saving;
  if (!pending) return null;
  return <p className="text-sm text-[#243833]">{saving}</p>;
}

function Status({ state }: { state: PackageActionState }) {
  if (!state.message) return null;
  return (
    <p className={`text-sm ${state.ok ? "text-[#0c5a47]" : "text-[#9b2c2c]"}`}>{state.message}</p>
  );
}

function SiteField({
  id,
  sites,
  disabled,
  errors,
}: {
  id: string;
  sites: { id: string; name: string }[];
  disabled: boolean;
  errors?: string[];
}) {
  const locale = useLocale();
  const t = ui(locale);
  if (sites.length === 1) {
    return <input type="hidden" name="siteId" value={sites[0].id} />;
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{t.dash.site}</Label>
      <select id={id} name="siteId" required disabled={disabled} className={selectClass} defaultValue="">
        <option value="" disabled>
          {locale === "sw" ? "Chagua site" : "Choose a site"}
        </option>
        {sites.map((site) => (
          <option key={site.id} value={site.id}>
            {site.name}
          </option>
        ))}
      </select>
      <FieldError errors={errors} />
    </div>
  );
}

export function PresetPackageForm({
  sites,
  disabled,
}: {
  sites: { id: string; name: string }[];
  disabled: boolean;
}) {
  const locale = useLocale();
  const t = ui(locale).forms;
  const [state, action] = useActionState<PackageActionState, FormData>(createPackage, {});

  return (
    <form action={action} className="grid gap-4">
      <SiteField id="preset-site" sites={sites} disabled={disabled} errors={state.errors?.siteId} />
      <div className="grid gap-3 sm:grid-cols-2">
        {PACKAGE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="submit"
            name="preset"
            value={preset.id}
            disabled={disabled}
            className="rounded-2xl border border-[#10231f]/10 bg-[#f7f4ee] px-4 py-3 text-left transition-colors hover:border-[#0f6e56] disabled:opacity-50"
          >
            <span className="block text-sm font-semibold text-[#10231f]">{preset.name}</span>
            <span className="mt-1 block text-base font-semibold text-[#0f6e56]">
              {formatTzs(preset.priceTzs)}
            </span>
            <span className="mt-1 block text-xs text-[#10231f]/65">
              {formatDuration(preset.durationMins, locale)} · {preset.downloadSpeed} {t.down} · {preset.maxDevices}{" "}
              {preset.maxDevices === 1 ? t.deviceOne : t.deviceMany}
            </span>
          </button>
        ))}
      </div>
      <PendingHint />
      <Status state={state} />
    </form>
  );
}

export function CustomPackageForm({
  sites,
  disabled,
}: {
  sites: { id: string; name: string }[];
  disabled: boolean;
}) {
  const t = ui(useLocale()).forms;
  const [state, action] = useActionState<PackageActionState, FormData>(createPackage, {});

  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <SiteField id="custom-site" sites={sites} disabled={disabled} errors={state.errors?.siteId} />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="package-name">{t.name}</Label>
          <Input id="package-name" name="name" placeholder="Masaa 6" required disabled={disabled} />
          <FieldError errors={state.errors?.name} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="priceTzs">{t.price}</Label>
          <Input id="priceTzs" name="priceTzs" type="number" min={100} step={1} required disabled={disabled} />
          <FieldError errors={state.errors?.priceTzs} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="durationMins">{t.duration}</Label>
          <Input
            id="durationMins"
            name="durationMins"
            type="number"
            min={5}
            step={1}
            placeholder="360"
            required
            disabled={disabled}
          />
          <FieldError errors={state.errors?.durationMins} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="uploadSpeed">{t.upload}</Label>
          <Input id="uploadSpeed" name="uploadSpeed" placeholder="2M" required disabled={disabled} />
          <FieldError errors={state.errors?.uploadSpeed} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="downloadSpeed">{t.download}</Label>
          <Input id="downloadSpeed" name="downloadSpeed" placeholder="5M" required disabled={disabled} />
          <FieldError errors={state.errors?.downloadSpeed} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="maxDevices">{t.maxDevices}</Label>
          <Input
            id="maxDevices"
            name="maxDevices"
            type="number"
            min={1}
            max={20}
            defaultValue={1}
            required
            disabled={disabled}
          />
          <FieldError errors={state.errors?.maxDevices} />
        </div>
      </div>
      <Status state={state} />
      <div>
        <Submit label={t.createPackage} />
      </div>
    </form>
  );
}

export function DeletePackageButton({
  packageId,
  disabled,
}: {
  packageId: string;
  disabled: boolean;
}) {
  const t = ui(useLocale()).forms;
  const [state, action] = useActionState<PackageActionState, FormData>(deletePackage, {});

  return (
    <form
      action={action}
      className="flex flex-col items-start gap-1"
      onSubmit={(event) => {
        if (!window.confirm(t.deleteAsk)) event.preventDefault();
      }}
    >
      <input type="hidden" name="packageId" value={packageId} />
      <Button type="submit" variant="secondary" disabled={disabled}>
        {t.delete}
      </Button>
      <Status state={state} />
    </form>
  );
}
