"use client";

import { useActionState } from "react";
import { createCashier, removeCashier, type CashierActionState } from "@/app/actions/cashiers";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { ui } from "@/lib/ui-copy";
import { FieldError, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function CreateCashierForm({
  sites,
  disabled,
}: {
  sites: { id: string; name: string }[];
  disabled: boolean;
}) {
  const t = ui(useLocale()).forms;
  const [state, action] = useActionState<CashierActionState, FormData>(createCashier, {});

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cashier-name">{t.name}</Label>
        <Input id="cashier-name" name="name" required disabled={disabled || sites.length === 0} />
        <FieldError errors={state.errors?.name} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cashier-email">{t.email}</Label>
        <Input id="cashier-email" name="email" type="email" required disabled={disabled || sites.length === 0} />
        <FieldError errors={state.errors?.email} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cashier-password">{t.password}</Label>
        <Input
          id="cashier-password"
          name="password"
          type="password"
          required
          disabled={disabled || sites.length === 0}
        />
        <FieldError errors={state.errors?.password} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="assignedSiteId">{t.assignedSite}</Label>
        <select
          id="assignedSiteId"
          name="assignedSiteId"
          required
          disabled={disabled || sites.length === 0}
          defaultValue={sites[0]?.id ?? ""}
          className="h-11 rounded-xl border border-[#10231f]/15 bg-white px-3 text-sm"
        >
          {sites.length === 0 ? <option value="">{t.createSiteFirst}</option> : null}
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>
        <FieldError errors={state.errors?.assignedSiteId} />
      </div>
      {state.message ? <p className="text-sm text-[#0c5a47] sm:col-span-2">{state.message}</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={disabled || sites.length === 0}>
          {t.createCashier}
        </Button>
      </div>
    </form>
  );
}

export function RemoveCashierButton({
  cashierId,
  cashierName,
  disabled,
}: {
  cashierId: string;
  cashierName: string;
  disabled: boolean;
}) {
  const actions = ui(useLocale()).actions;
  const forms = ui(useLocale()).forms;
  const [state, action] = useActionState<CashierActionState, FormData>(removeCashier, {});

  return (
    <form
      action={action}
      className="flex flex-col gap-1"
      onSubmit={(event) => {
        if (!window.confirm(actions.cashierRemoveAsk(cashierName))) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="cashierId" value={cashierId} />
      <Button
        type="submit"
        variant="secondary"
        disabled={disabled}
        className="text-[#9b2c2c] hover:bg-[#f8e8e8]"
      >
        {forms.removeCashier}
      </Button>
      {state.message ? (
        <p className="text-xs font-medium text-[#0c5a47]">{state.message}</p>
      ) : null}
    </form>
  );
}
