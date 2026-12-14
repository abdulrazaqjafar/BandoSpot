import { Suspense } from "react";
import { headers } from "next/headers";
import { PageLoading } from "@/components/ui/page-loading";
import { notFound } from "next/navigation";
import { PortalScreen } from "@/components/portal/portal-screen";
import { fingerprintUserAgent } from "@/lib/fingerprint";
import { prisma } from "@/lib/prisma";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

async function PortalPanel({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { siteId } = await params;
  const query = await searchParams;
  const site = await prisma.site.findUnique({
    where: { id: siteId },
    include: { packages: { orderBy: { priceTzs: "asc" } } },
  });
  if (!site) notFound();

  const headerList = await headers();
  const device = fingerprintUserAgent(headerList.get("user-agent"));

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#10231f]">
      <PortalScreen
        siteId={site.id}
        siteName={site.name}
        deviceModel={device.deviceModel}
        osName={device.osName}
        packages={site.packages.map((item) => ({
          id: item.id,
          name: item.name,
          priceTzs: item.priceTzs,
          durationMins: item.durationMins,
        }))}
        router={{
          mac: one(query.mac),
          ip: one(query.ip),
          linkLogin: one(query["link-login"]),
          chapId: one(query["chap-id"]),
          chapChallenge: one(query["chap-challenge"]),
        }}
      />
    </div>
  );
}

export default function PortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-[#f4f1ea] px-4 py-12">
          <PageLoading />
        </div>
      }
    >
      <PortalPanel params={params} searchParams={searchParams} />
    </Suspense>
  );
}
