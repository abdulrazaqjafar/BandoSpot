import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl border border-[#10231f]/15 bg-white px-3 text-sm text-[#10231f] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] outline-none transition placeholder:text-[#5c6f6a] focus:border-[#0f6e56] focus:ring-2 focus:ring-[#0f6e56]/20",
        className,
      )}
      {...props}
    />
  );
}
