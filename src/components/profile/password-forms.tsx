"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { changeOwnPassword, resetCashierPassword, type ProfileState } from "@/app/actions/profile";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { FieldError, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { messages } from "@/lib/i18n";

function Save({ label }: { label: string }) {
  const { pending } = useFormStatus();
  const wait = messages(useLocale()).auth.wait;
  return (
    <Button type="submit" disabled={pending}>
      {pending ? wait : label}
    </Button>
  );
}

export function ChangePasswordForm() {
  const copy = messages(useLocale()).profile;
  const [state, action] = useActionState<ProfileState, FormData>(changeOwnPassword, {});
  return (
    <form action={action} className="grid max-w-md gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="currentPassword">{copy.current}</Label>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
        <FieldError errors={state.errors?.currentPassword} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="newPassword">{copy.next}</Label>
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required />
        <FieldError errors={state.errors?.newPassword} />
      </div>
      {state.message ? (
        <p className={`text-sm font-medium ${state.ok ? "text-[#0c5a47]" : "text-[#9b2c2c]"}`}>{state.message}</p>
      ) : null}
      <div>
        <Save label={copy.save} />
      </div>
    </form>
  );
}

export function ResetCashierPasswordForm({ cashierId, disabled }: { cashierId: string; disabled: boolean }) {
  const copy = messages(useLocale()).profile;
  const [state, action] = useActionState<ProfileState, FormData>(resetCashierPassword, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="cashierId" value={cashierId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`password-${cashierId}`} className="sr-only">
          {copy.next}
        </Label>
        <Input
          id={`password-${cashierId}`}
          name="newPassword"
          type="password"
          autoComplete="new-password"
          placeholder={copy.next}
          className="w-44"
          required
          disabled={disabled}
        />
      </div>
      <Button type="submit" variant="secondary" disabled={disabled}>
        {copy.reset}
      </Button>
      <FieldError errors={state.errors?.newPassword} />
      {state.message ? (
        <p className={`text-xs font-medium ${state.ok ? "text-[#0c5a47]" : "text-[#9b2c2c]"}`}>{state.message}</p>
      ) : null}
    </form>
  );
}
