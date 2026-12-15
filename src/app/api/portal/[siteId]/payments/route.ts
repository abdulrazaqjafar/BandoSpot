export const maxDuration = 30;
import { fingerprintUserAgent } from "@/lib/fingerprint";
import { readPortalContext, startVoucherPurchase } from "@/lib/fulfillment";
import { localeFromCookieHeader } from "@/lib/i18n";
import { localize } from "@/lib/phrases";

export async function POST(request: Request, context: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await context.params;
  const locale = localeFromCookieHeader(request.headers.get("cookie"));
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.packageId !== "string" || typeof body.phone !== "string") {
    return Response.json({ error: localize(locale, "Chagua kifurushi na namba ya simu.") }, { status: 400 });
  }

  const device = fingerprintUserAgent(request.headers.get("user-agent"));
  const portal = readPortalContext({
    mac: body.mac,
    ip: body.ip,
    linkLogin: body.linkLogin,
    chapId: body.chapId,
    chapChallenge: body.chapChallenge,
    deviceModel: device.deviceModel,
    osName: device.osName,
  });
  if ("error" in portal) return Response.json({ error: localize(locale, portal.error) }, { status: 400 });

  const result = await startVoucherPurchase({
    siteId,
    packageId: body.packageId,
    phone: body.phone,
    context: portal,
  });
  if ("error" in result) return Response.json({ error: localize(locale, result.error ?? "") }, { status: 400 });
  return Response.json(result);
}
