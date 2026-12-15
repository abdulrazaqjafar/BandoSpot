export const maxDuration = 30;
import { pollSaasPayment } from "@/lib/fulfillment";

export async function GET(request: Request, context: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await context.params;
  const token = request.headers.get("x-payment-token") ?? "";
  if (!token) return Response.json({ error: "Payment not found." }, { status: 401 });
  const result = await pollSaasPayment(paymentId, token);
  if ("error" in result) return Response.json(result, { status: 404 });
  return Response.json(result);
}
