export const maxDuration = 30;
import { applySnippeEvent } from "@/lib/fulfillment";
import { SnippeError, verifySnippeWebhook } from "@/lib/snippe";

export async function POST(request: Request) {
  const rawBody = await request.text();
  try {
    const event = verifySnippeWebhook({
      rawBody,
      signature: request.headers.get("x-webhook-signature"),
      timestamp: request.headers.get("x-webhook-timestamp"),
      signingKey: process.env.SNIPPE_WEBHOOK_SECRET?.trim() ?? "",
    });
    await applySnippeEvent(event);
    return new Response("OK", { status: 200 });
  } catch (error) {
    const status = error instanceof SnippeError ? error.status : 500;
    const message = status === 400 ? "Invalid webhook" : "Webhook failed";
    return new Response(message, { status });
  }
}
