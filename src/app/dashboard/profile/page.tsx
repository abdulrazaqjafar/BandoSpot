import { Suspense } from "react";
import { Role } from "@prisma/client";
import { ChangePasswordForm } from "@/components/profile/password-forms";
import { PageLoading } from "@/components/ui/page-loading";
import { isOwner } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { prisma } from "@/lib/prisma";

async function ProfilePanel() {
  const user = await requireUser();
  const t = messages(await getLocale());
  const copy = t.profile;
  const owner = isOwner(user.role);
  const site = user.assignedSiteId
    ? await prisma.site.findUnique({
        where: { id: user.assignedSiteId },
        select: { name: true },
      })
    : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#10231f]">{copy.title}</h1>
        <p className="mt-1 text-sm text-[#243833]">{copy.body}</p>
      </div>
      <section className="panel p-5">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#3e524c]">{copy.name}</dt>
            <dd className="mt-1 text-sm font-medium text-[#10231f]">{user.name}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#3e524c]">{copy.email}</dt>
            <dd className="mt-1 text-sm font-medium text-[#10231f]">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#3e524c]">{copy.organization}</dt>
            <dd className="mt-1 text-sm font-medium text-[#10231f]">{user.organizationName}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#3e524c]">{copy.role}</dt>
            <dd className="mt-1 text-sm font-medium text-[#10231f]">
              {user.role === Role.TENANT_OWNER ? t.owner : t.cashier}
              {site ? ` · ${site.name}` : ""}
            </dd>
          </div>
        </dl>
      </section>
      {owner ? (
        <section className="panel p-5">
          <h2 className="text-lg font-semibold text-[#10231f]">{copy.passwordTitle}</h2>
          <p className="mt-1 mb-4 text-sm text-[#243833]">{copy.passwordBody}</p>
          <ChangePasswordForm />
        </section>
      ) : (
        <section className="rounded-2xl border border-[#e8a317] bg-[#f8efe0] px-5 py-4 text-[#6b4a12]">
          <h2 className="text-lg font-semibold">{copy.cashierTitle}</h2>
          <p className="mt-1 text-sm leading-6">{copy.cashierBody}</p>
        </section>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProfilePanel />
    </Suspense>
  );
}
