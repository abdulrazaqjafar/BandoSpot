"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff, Lock, ShieldAlert } from "lucide-react";
import { login, register, type AuthState } from "@/app/actions/auth";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { FieldError, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { messages } from "@/lib/i18n";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  const wait = messages(useLocale()).auth.wait;
  return (
    <Button type="submit" disabled={pending} className="h-11 w-full gap-2 font-semibold">
      <Lock className="size-4" />
      <span>{pending ? wait : label}</span>
    </Button>
  );
}

function getPasswordStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export function RegisterForm() {
  const locale = useLocale();
  const isSw = locale === "sw";
  const t = messages(locale).auth;
  const [state, action] = useActionState<AuthState, FormData>(register, {});
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [renderedAt, setRenderedAt] = useState(0);

  useEffect(() => {
    setRenderedAt(Date.now());
  }, []);

  const strength = getPasswordStrength(password);
  const strengthLabels = isSw
    ? ["Dhaifu", "Wastani", "Imara", "Imara Sana"]
    : ["Weak", "Fair", "Good", "Strong"];
  const strengthColors = [
    "bg-red-500",
    "bg-amber-500",
    "bg-emerald-500",
    "bg-[#0f6e56]",
  ];

  return (
    <form action={action} className="flex flex-col gap-4">
      {/* Anti-bot honeypot & timing fields */}
      <input type="hidden" name="_ts" value={renderedAt} />
      <div className="hidden" aria-hidden="true">
        <label htmlFor="reg-website">Website</label>
        <input id="reg-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="organizationName">{t.organization}</Label>
        <Input
          id="organizationName"
          name="organizationName"
          placeholder="Kariakoo Hotspot"
          maxLength={80}
          required
        />
        <FieldError errors={state.errors?.organizationName} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">{t.name}</Label>
        <Input
          id="name"
          name="name"
          placeholder="Amina Hassan"
          autoComplete="name"
          maxLength={80}
          required
        />
        <FieldError errors={state.errors?.name} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">{t.email}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={120}
          required
        />
        <FieldError errors={state.errors?.email} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">{t.password}</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pr-10"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-[#3e524c] hover:text-[#10231f]"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>

        {/* Password strength bar */}
        {password.length > 0 ? (
          <div className="mt-1 space-y-1">
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    idx < strength ? strengthColors[strength - 1] : "bg-[#10231f]/15"
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-[#3e524c]">
              {isSw ? "Nguvu ya nenosiri: " : "Strength: "}
              <span className="font-semibold text-[#10231f]">
                {strengthLabels[Math.max(0, strength - 1)]}
              </span>
              {" • "}
              {isSw
                ? "Herufi 8+, kubwa, ndogo & namba"
                : "8+ chars, uppercase, lowercase & number"}
            </p>
          </div>
        ) : null}

        <FieldError errors={state.errors?.password} />
      </div>

      {state.message ? (
        <div className="flex items-start gap-2 rounded-xl border border-[#9b2c2c]/30 bg-[#9b2c2c]/10 p-3 text-sm text-[#9b2c2c]">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      ) : null}

      <Submit label={t.startTrialButton} />
    </form>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const locale = useLocale();
  const t = messages(locale);
  const [state, action] = useActionState<AuthState, FormData>(login, {});
  const [showPassword, setShowPassword] = useState(false);
  const [renderedAt, setRenderedAt] = useState(0);

  useEffect(() => {
    setRenderedAt(Date.now());
  }, []);

  return (
    <form action={action} className="flex flex-col gap-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <input type="hidden" name="_ts" value={renderedAt} />
      <div className="hidden" aria-hidden="true">
        <label htmlFor="login-website">Website</label>
        <input id="login-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">{t.auth.email}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={120}
          required
        />
        <FieldError errors={state.errors?.email} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">{t.auth.password}</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="pr-10"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-[#3e524c] hover:text-[#10231f]"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <FieldError errors={state.errors?.password} />
      </div>

      {state.message ? (
        <div className="flex items-start gap-2 rounded-xl border border-[#9b2c2c]/30 bg-[#9b2c2c]/10 p-3 text-sm text-[#9b2c2c]">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      ) : null}

      <Submit label={t.signIn} />
    </form>
  );
}
