export const maxDuration = 30;
import { decryptSecret } from "@/lib/crypto";
import { applySnippeEvent } from "@/lib/fulfillment";
import { prisma } from "@/lib/prisma";
import { SnippeError, verifySnippeWebhook } from "@/lib/snippe";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const url = new URL(request.url);
  const orgId = url.searchParams.get("orgId")?.trim() || null;

  try {
    let signingKey = process.env.SNIPPE_WEBHOOK_SECRET?.trim() ?? "";

    if (orgId) {
      const org = await prisma.organization.findUnique({
        where: { id: orgId },
        select: { paymentMode: true, customSnippeWebhookSecret: true },
      });
      if (!org || org.paymentMode !== "CUSTOM_SNIPPE") {
        return new Response("Invalid organization webhook", { status: 400 });
      }
      const decrypted = decryptSecret(org.customSnippeWebhookSecret);
      if (!decrypted) {
        return new Response("Webhook secret not configured", { status: 400 });
      }
      signingKey = decrypted;
    }

    const event = verifySnippeWebhook({
      rawBody,
      signature: request.headers.get("x-webhook-signature"),
      timestamp: request.headers.get("x-webhook-timestamp"),
      signingKey,
    });
    await applySnippeEvent(event);
    return new Response("OK", { status: 200 });
  } catch (error) {
    const status = error instanceof SnippeError ? error.status : 500;
    const message = status === 400 ? "Invalid webhook" : "Webhook failed";
    return new Response(message, { status });
  }
}