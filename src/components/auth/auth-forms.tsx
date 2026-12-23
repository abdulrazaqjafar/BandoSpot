"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";
import { login, register, verifyLoginOtp, type AuthState } from "@/app/actions/auth";
import { useLocale } from "@/components/locale-provider";
import { FieldError, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { messages } from "@/lib/i18n";

const SEP = " \u00B7 ";

function Submit({ label, admin }: { label: string; admin?: boolean }) {
  const { pending } = useFormStatus();
  const wait = messages(useLocale()).auth.wait;
  const btnClass = admin
    ? "mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1f1440] px-5 text-sm font-bold text-[#f8efd6] shadow-[0_12px_28px_-10px_rgba(31,20,64,0.45)] transition hover:bg-[#2a1a52] active:scale-[0.99] disabled:opacity-60"
    : "mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0f6e56] px-5 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(15,110,86,0.55)] transition hover:bg-[#0b5844] active:scale-[0.99] disabled:opacity-60";
  return (
    <button
      type="submit"
      disabled={pending}
      className={btnClass}
    >
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" />
          <span>{wait}</span>
        </>
      ) : (
        <>
          <span>{label}</span>
          <ArrowRight className="size-4" />
        </>
      )}
    </button>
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
        <div className="relative">
          <Building2 className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="organizationName"
            name="organizationName"
            placeholder="Kariakoo Hotspot"
            maxLength={80}
            className="h-11 rounded-xl border-slate-300 bg-slate-50/50 pl-10 focus:border-[#0f6e56] focus:bg-white"
            required
          />
        </div>
        <FieldError errors={state.errors?.organizationName} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">{t.name}</Label>
        <div className="relative">
          <User className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="name"
            name="name"
            placeholder="Amina Hassan"
            autoComplete="name"
            maxLength={80}
            className="h-11 rounded-xl border-slate-300 bg-slate-50/50 pl-10 focus:border-[#0f6e56] focus:bg-white"
            required
          />
        </div>
        <FieldError errors={state.errors?.name} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">{t.email}</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="you@business.co.tz"
            autoComplete="email"
            maxLength={120}
            className="h-11 rounded-xl border-slate-300 bg-slate-50/50 pl-10 focus:border-[#0f6e56] focus:bg-white"
            required
          />
        </div>
        <FieldError errors={state.errors?.email} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">{t.password}</Label>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 rounded-xl border-slate-300 bg-slate-50/50 pr-10 pl-10 focus:border-[#0f6e56] focus:bg-white"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-slate-700"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>

        {password.length > 0 ? (
          <div className="mt-1 space-y-1">
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    idx < strength ? strengthColors[strength - 1] : "bg-slate-200"
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-500">
              {isSw ? "Nguvu ya nenosiri: " : "Strength: "}
              <span className="font-semibold text-slate-800">
                {strengthLabels[Math.max(0, strength - 1)]}
              </span>
              {SEP}
              {isSw
                ? "Herufi 8+, kubwa, ndogo & namba"
                : "8+ chars, uppercase, lowercase & number"}
            </p>
          </div>
        ) : null}

        <FieldError errors={state.errors?.password} />
      </div>

      {state.message ? (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-900">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-red-600" />
          <span>{state.message}</span>
        </div>
      ) : null}

      <Submit label={t.startTrialButton} />
    </form>
  );
}

export function LoginForm({
  next,
  adminPortal = false,
}: {
  next?: string;
  adminPortal?: boolean;
}) {
  const locale = useLocale();
  const isSw = locale === "sw";
  const t = messages(locale);
  const [loginState, loginAction] = useActionState<AuthState, FormData>(login, {});
  const [otpState, otpAction] = useActionState<AuthState, FormData>(verifyLoginOtp, {});
  const [resetToPassword, setResetToPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [renderedAt, setRenderedAt] = useState(0);
  const [otpCode, setOtpCode] = useState("");
  const [isVerifyingOtp, startOtpTransition] = useTransition();
  const lastSubmittedCodeRef = useRef<string>("");

  useEffect(() => {
    setRenderedAt(Date.now());
  }, []);

  useEffect(() => {
    if (loginState.otpRequired) {
      setResetToPassword(false);
    }
  }, [loginState]);

  useEffect(() => {
    setOtpCode("");
    lastSubmittedCodeRef.current = "";
  }, [loginState.challengeToken, resetToPassword]);

  useEffect(() => {
    if (otpState.message || otpState.errors?.code) {
      lastSubmittedCodeRef.current = "";
    }
  }, [otpState]);

  const activeOtp = !resetToPassword && Boolean(otpState.otpRequired || loginState.otpRequired);
  const challengeToken = otpState.challengeToken || loginState.challengeToken || "";
  const maskedEmail = otpState.maskedEmail || loginState.maskedEmail || "";

  const submitOtpCode = (codeValue: string) => {
    const clean = codeValue.replace(/\D/g, "").slice(0, 6);
    if (clean.length !== 6 || !challengeToken || isVerifyingOtp) return;
    if (lastSubmittedCodeRef.current === clean) return;
    lastSubmittedCodeRef.current = clean;

    const fd = new FormData();
    fd.set("challengeToken", challengeToken);
    fd.set("maskedEmail", maskedEmail);
    fd.set("code", clean);

    startOtpTransition(() => {
      otpAction(fd);
    });
  };

  const handleOtpChange = (rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, "").slice(0, 6);
    setOtpCode(digitsOnly);
    if (digitsOnly.length === 6) {
      submitOtpCode(digitsOnly);
    } else {
      lastSubmittedCodeRef.current = "";
    }
  };

  const handleOtpSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitOtpCode(otpCode);
  };

  const accent = adminPortal ? "#6b4a12" : "#0f6e56";
  const focusRing = adminPortal ? "focus:border-[#6b4a12]" : "focus:border-[#0f6e56]";
  const otpBannerClass = adminPortal
    ? "rounded-2xl border border-[#e8a317]/35 bg-[#f8f4ec] p-3.5 text-xs leading-5 text-[#1f1440]"
    : "rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs leading-5 text-emerald-950";
  const submitBtnClass = adminPortal
    ? "mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1f1440] px-5 text-sm font-bold text-[#f8efd6] shadow-[0_12px_28px_-10px_rgba(31,20,64,0.45)] transition hover:bg-[#2a1a52] active:scale-[0.99] disabled:opacity-60"
    : "mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0f6e56] px-5 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(15,110,86,0.55)] transition hover:bg-[#0b5844] active:scale-[0.99] disabled:opacity-60";

  if (activeOtp && challengeToken) {
    return (
      <form onSubmit={handleOtpSubmit} noValidate className="flex flex-col gap-4">
        <input type="hidden" name="challengeToken" value={challengeToken} />
        <input type="hidden" name="maskedEmail" value={maskedEmail} />

        <div className={otpBannerClass}>
          <div className="flex items-center gap-2 font-bold" style={{ color: accent }}>
            <ShieldCheck className="size-4 shrink-0" />
            <span>
              {isSw ? "Thibitisha Msimbo wa Usalama (2FA)" : "Two-Factor Verification (2FA)"}
            </span>
          </div>
          <p className="mt-1 text-slate-700">
            {isSw
              ? `Tumetuma msimbo wa tarakimu 6 kwenda ${maskedEmail || "barua pepe yako"}. Msimbo utaisha baada ya dakika 5.`
              : `We sent a 6-digit security code to ${maskedEmail || "your email"}. It expires in 5 minutes.`}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="otp-code">
            {isSw ? "Msimbo wa tarakimu 6 (OTP)" : "6-digit verification code"}
          </Label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="otp-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otpCode}
              onChange={(e) => handleOtpChange(e.target.value)}
              disabled={isVerifyingOtp}
              autoFocus
              className={`h-12 rounded-xl border-slate-300 bg-slate-50/50 pl-10 font-mono text-lg font-extrabold tracking-[0.35em] focus:bg-white ${focusRing}`}
              required
            />
          </div>
          <FieldError errors={otpState.errors?.code} />
        </div>

        {isVerifyingOtp ? (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-[#0f6e56]">
            <Loader2 className="size-4 shrink-0 animate-spin" />
            <span>
              {isSw
                ? "Inahakiki msimbo wa tarakimu 6 kiotomatiki..."
                : "Auto-verifying your 6-digit code..."}
            </span>
          </div>
        ) : null}

        {otpState.message ? (
          <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-900">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-red-600" />
            <span>{otpState.message}</span>
          </div>
        ) : null}

        <button type="submit" disabled={isVerifyingOtp || otpCode.length !== 6} className={submitBtnClass}>
          {isVerifyingOtp ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>{t.auth.wait}</span>
            </>
          ) : (
            <>
              <span>{isSw ? "Thibitisha na Ingia" : "Verify & Sign in"}</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setResetToPassword(true)}
          className={
            adminPortal
              ? "text-center text-xs font-semibold text-slate-500 transition hover:text-[#6b4a12]"
              : "text-center text-xs font-semibold text-slate-500 transition hover:text-[#0f6e56]"
          }
        >
          {isSw ? "Rudi nyuma / Tumia akaunti nyingine" : "Back to email & password"}
        </button>
      </form>
    );
  }

  return (
    <form action={loginAction} className="flex flex-col gap-4">
      {adminPortal ? <input type="hidden" name="adminPortal" value="1" /> : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <input type="hidden" name="_ts" value={renderedAt} />
      <div className="hidden" aria-hidden="true">
        <label htmlFor="login-website">Website</label>
        <input id="login-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">{t.auth.email}</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="email"
            name="email"
            type="email"
            placeholder={adminPortal ? "ADMIN_EMAIL on server (.env)" : "you@business.co.tz"}
            autoComplete="email"
            maxLength={120}
            className={`h-11 rounded-xl border-slate-300 bg-slate-50/50 pl-10 focus:bg-white ${focusRing}`}
            required
          />
        </div>
        <FieldError errors={loginState.errors?.email} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">{t.auth.password}</Label>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className={`h-11 rounded-xl border-slate-300 bg-slate-50/50 pr-10 pl-10 focus:bg-white ${focusRing}`}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-slate-700"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <FieldError errors={loginState.errors?.password} />
      </div>

      {loginState.message ? (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-900">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-red-600" />
          <span>{loginState.message}</span>
        </div>
      ) : null}

      <Submit label={t.signIn} admin={adminPortal} />
    </form>
  );
}
