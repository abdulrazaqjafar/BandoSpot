export const maxDuration = 30;

import { decryptSecret } from "@/lib/crypto";
import { applySnippeEvent } from "@/lib/fulfillment";
import { prisma } from "@/lib/prisma";
import { SnippeError, verifySnippeWebhook } from "@/lib/snippe";

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (!rawBody.trim()) {
    return new Response("Empty webhook payload", { status: 400 });
  }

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

    const reference = event.data?.reference?.trim();
    if (!reference) {
      return new Response("Missing payment reference", { status: 400 });
    }

    try {
      await applySnippeEvent({
        ...event,
        data: {
          ...event.data,
          reference,
        },
      });
    } catch (applyError) {
      console.error("[BandoSpot Snippe Webhook] applySnippeEvent failed", { reference, orgId, applyError });
      throw applyError;
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    if (error instanceof SnippeError) {
      if (error.status >= 500) {
        console.error("[BandoSpot Snippe Webhook Config Error]", error.message);
      }
      return new Response(error.status >= 500 ? "Webhook misconfigured" : error.message, {
        status: error.status,
      });
    }

    console.error("[BandoSpot Snippe Webhook Error]", {
      orgId,
      error,
    });
    return new Response("Webhook processing failed", { status: 500 });
  }
}
