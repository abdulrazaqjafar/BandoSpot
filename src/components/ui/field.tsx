"use client";

import type { LabelHTMLAttributes } from "react";
import { useLocale } from "@/components/locale-provider";
import { localize } from "@/lib/phrases";
import { cn } from "@/lib/utils";

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("text-sm font-medium text-[#10231f]", className)}
      {...props}
    />
  );
}

export function FieldError({ errors }: { errors?: string[] }) {
  const locale = useLocale();
  if (!errors?.length) return null;
  return <p className="text-sm text-[#9b2c2c]">{localize(locale, errors[0])}</p>;
}
