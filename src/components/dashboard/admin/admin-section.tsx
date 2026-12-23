import type { ReactNode } from "react";

export function AdminSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#10231f]/12 bg-white p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-[#10231f]">{title}</h2>
        {description ? <p className="mt-1 text-sm text-[#10231f]/70">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}