import { Role, VoucherStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const user = await requireUser();
  const { sessionId } = await params;

  const session = await prisma.deviceSession.findFirst({
    where:
      user.role === Role.SITE_CASHIER
        ? { id: sessionId, organizationId: user.organizationId, siteId: user.assignedSiteId ?? "unassigned" }
        : { id: sessionId, organizationId: user.organizationId },
    select: { id: true, voucherId: true },
  });

  if (!session) {
    return Response.json({ error: "Session not found" }, { status: 404 });
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.deviceSession.update({
      where: { id: session.id },
      data: { isOnline: false, downloadBps: 0, uploadBps: 0 },
    });
    if (session.voucherId) {
      await tx.voucher.update({
        where: { id: session.voucherId },
        data: { status: VoucherStatus.EXPIRED, expiresAt: now },
      });
    }
  });

  return Response.json({ ok: true, macOrSessionRevoked: session.id });
}
