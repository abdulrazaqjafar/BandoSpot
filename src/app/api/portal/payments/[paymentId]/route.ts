export const maxDuration = 30;
import { pollVoucherPayment } from "@/lib/fulfillment";
import { localeFromCookieHeader } from "@/lib/i18n";
import { localize } from "@/lib/phrases";

export async function GET(request: Request, context: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await context.params;
  const token = request.headers.get("x-payment-token") ?? "";
  const locale = localeFromCookieHeader(request.headers.get("cookie"));
  if (!token) return Response.json({ error: localize(locale, "Malipo hayapatikani.") }, { status: 401 });
  const result = await pollVoucherPayment(paymentId, token);
  if ("error" in result) return Response.json({ error: localize(locale, result.error) }, { status: 404 });
  return Response.json(result);
}
