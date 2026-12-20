"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { generateVouchers, type VoucherActionState } from "@/app/actions/vouchers";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { ui } from "@/lib/ui-copy";
import { FieldError, Label } from "@/components/ui/field";
import { formatDuration, formatTzs } from "@/lib/packages";

const quantities = [1, 5, 10, 20, 50, 100] as const;

function Submit({ quantity }: { quantity: number }) {
  const { pending } = useFormStatus();
  const t = ui(useLocale()).forms;
  const count = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  return (
    <Button type="submit" disabled={pending}>
      {pending ? t.generating : t.generateCount(count)}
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
  const [quantity, setQuantity] = useState(1);

  const applyQuantity = (value: number) => {
    if (!Number.isFinite(value)) {
      setQuantity(1);
      return;
    }
    setQuantity(Math.min(100, Math.max(1, Math.trunc(value))));
  };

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
        <p className="text-xs text-[#3e524c]">{t.qtyHint}</p>
        <div className="flex flex-wrap gap-2">
          {quantities.map((count) => (
            <button
              key={count}
              type="button"
              disabled={disabled}
              onClick={() => applyQuantity(count)}
              className={
                "rounded-full border px-3 py-2 text-sm font-medium transition " +
                (quantity === count
                  ? "border-[#0f6e56] bg-[#e7f5ef] text-[#0c5a47]"
                  : "border-[#10231f]/15 bg-white text-[#10231f] hover:border-[#0f6e56]/40")
              }
            >
              {count}
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#3e524c]">{t.customQty}</span>
          <input
            type="number"
            name="quantity"
            min={1}
            max={100}
            required
            disabled={disabled}
            value={quantity}
            onChange={(event) => applyQuantity(Number(event.target.value))}
            className="h-11 w-28 rounded-xl border border-[#10231f]/15 bg-white px-3 text-sm"
          />
        </label>
        <FieldError errors={state.errors?.quantity} />
      </fieldset>
      {state.message ? <p className="text-sm text-[#9b2c2c]">{state.message}</p> : null}
      <div>
        <Submit quantity={quantity} />
      </div>
    </form>
  );
}
