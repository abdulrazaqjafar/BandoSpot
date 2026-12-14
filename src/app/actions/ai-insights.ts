"use server";

import { AiAlertKind } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { canAccessSite, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { runDiagnostic } from "@/lib/ai-insights";

function refresh() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/ai-insights");
}

export async function markAiAlertRead(formData: FormData) {
  const user = await requireUser();
  const fingerprint = String(formData.get("fingerprint") ?? "");
  const siteId = String(formData.get("siteId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const title = String(formData.get("title") ?? "").slice(0, 160);
  const message = String(formData.get("message") ?? "").slice(0, 2000);
  const basis = String(formData.get("basis") ?? "");
  if (!fingerprint || !siteId || (kind !== "CAPACITY_WARNING" && kind !== "CLIENT_ISSUE")) return;

  const site = await prisma.site.findFirst({
    where: { id: siteId, organizationId: user.organizationId },
    select: { id: true, organizationId: true },
  });
  if (!site || !canAccessSite(user, site)) return;

  const now = new Date();
  await prisma.aiAlert.upsert({
    where: { organizationId_fingerprint: { organizationId: user.organizationId, fingerprint } },
    create: {
      kind: kind === "CAPACITY_WARNING" ? AiAlertKind.CAPACITY_WARNING : AiAlertKind.CLIENT_ISSUE,
      fingerprint,
      basis,
      title: title || "Alert",
      message,
      deviceModel: String(formData.get("deviceModel") ?? "") || null,
      macAddress: String(formData.get("macAddress") ?? "") || null,
      ipAddress: String(formData.get("ipAddress") ?? "") || null,
      readAt: now,
      organizationId: user.organizationId,
      siteId: site.id,
    },
    update: { readAt: now },
  });
  refresh();
}

export async function runLiveDiagnostic() {
  const user = await requireUser();
  await runDiagnostic(user);
  refresh();
}
