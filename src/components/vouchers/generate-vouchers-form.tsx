"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { generateVouchers, type VoucherActionState } from "@/app/actions/vouchers";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { ui } from "@/lib/ui-copy";
import { FieldError, Label } from "@/components/ui/field";
import { formatDuration, formatTzs } from "@/lib/packages";

const quantities = [10, 50, 100] as const;

function Submit() {
  const { pending } = useFormStatus();
  const t = ui(useLocale()).forms;
  return (
    <Button type="submit" disabled={pending}>
      {pending ? t.generating : t.generate}
    </Button>
  );
}

export function GenerateVouchersForm({
  packages,
  disabled,
}: {
  packages: {
    id: string;
    name: string;
    priceTzs: number;
    durationMins: number;
  }[];
  disabled: boolean;
}) {
  const locale = useLocale();
  const t = ui(locale).forms;
  const [state, action] = useActionState<VoucherActionState, FormData>(generateVouchers, {});

  return (
    <form action={action} className="mt-4 grid gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`package-${packages[0]?.id ?? "none"}`}>{t.package}</Label>
        <select
          id={`package-${packages[0]?.id ?? "none"}`}
          name="packageId"
          required
          disabled={disabled}
          defaultValue={packages[0]?.id}
          className="h-11 rounded-xl border border-[#10231f]/15 bg-white px-3 text-sm"
        >
          {packages.map((internetPackage) => (
            <option key={internetPackage.id} value={internetPackage.id}>
              {internetPackage.name} · {formatTzs(internetPackage.priceTzs)} ·{" "}
              {formatDuration(internetPackage.durationMins, locale)}
            </option>
          ))}
        </select>
        <FieldError errors={state.errors?.packageId} />
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-[#10231f]">{t.howMany}</legend>
        <div className="flex flex-wrap gap-2">
          {quantities.map((count) => (
            <label
              key={count}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-[#10231f]/15 px-3 py-2 text-sm has-[:checked]:border-[#0f6e56] has-[:checked]:bg-[#e7f5ef]"
            >
              <input
                type="radio"
                name="quantity"
                value={count}
                defaultChecked={count === 10}
                disabled={disabled}
                className="accent-[#0f6e56]"
              />
              {count}
            </label>
          ))}
        </div>
        <FieldError errors={state.errors?.quantity} />
      </fieldset>
      {state.message ? <p className="text-sm text-[#9b2c2c]">{state.message}</p> : null}
      <div>
        <Submit />
      </div>
    </form>
  );
}
