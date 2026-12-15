import { prisma } from "@/lib/prisma";
import { buildHotspotLoginHtml } from "@/lib/vendors/mikrotik";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  const site = await prisma.site.findUnique({
    where: { id: siteId },
    select: { id: true },
  });
  if (!site) {
    return new Response("Site not found", { status: 404 });
  }

  return new Response(buildHotspotLoginHtml(site.id), {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}