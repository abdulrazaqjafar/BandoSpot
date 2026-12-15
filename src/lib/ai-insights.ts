import "server-only";

import { AiAlertKind, Role } from "@prisma/client";
import type { CurrentUser } from "@/lib/auth";
import {
  alertFingerprint,
  analyzeSites,
  narrateReport,
  type AdvisorAlert,
  type HealthReport,
} from "@/lib/ai-advisor";
import { getLocale } from "@/lib/locale";
import { prisma } from "@/lib/prisma";

export type InsightView = {
  report: HealthReport;
  cards: {
    alert: AdvisorAlert;
    fingerprint: string;
    readAt: Date | null;
    message: string;
  }[];
};

function siteFilter(user: Pick<CurrentUser, "role" | "organizationId" | "assignedSiteId">) {
  if (user.role === Role.SITE_CASHIER) {
    return { id: user.assignedSiteId ?? "unassigned", organizationId: user.organizationId };
  }
  return { organizationId: user.organizationId };
}

export async function loadHealthReport(user: Pick<CurrentUser, "role" | "organizationId" | "assignedSiteId">) {
  const sites = await prisma.site.findMany({
    where: siteFilter(user),
    orderBy: { name: "asc" },
    include: {
      deviceSessions: {
        where: { lastSeenAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        take: 250,
        select: {
          macAddress: true,
          ipAddress: true,
          deviceModel: true,
          latencyMs: true,
          dropCount: true,
          isOnline: true,
          lastSeenAt: true,
        },
      },
    },
  });

  return analyzeSites(
    sites.map((site) => ({
      id: site.id,
      name: site.name,
      routerModel: site.routerModel,
      maxRecommendedUsers: site.maxRecommendedUsers,
      sessions: site.deviceSessions,
    })),
    new Date(),
    await getLocale(),
  );
}

export async function loadInsights(
  user: Pick<CurrentUser, "role" | "organizationId" | "assignedSiteId">,
): Promise<InsightView> {
  const report = await loadHealthReport(user);
  const fingerprints = report.alerts.map((alert) => alertFingerprint(alert));
  const stored =
    fingerprints.length === 0
      ? []
      : await prisma.aiAlert.findMany({
          where: { organizationId: user.organizationId, fingerprint: { in: fingerprints } },
        });
  const byFingerprint = new Map(stored.map((row) => [row.fingerprint, row]));

  return {
    report,
    cards: report.alerts.map((alert) => {
      const fingerprint = alertFingerprint(alert);
      const row = byFingerprint.get(fingerprint);
      const useSaved = Boolean(row?.enhanced && row.basis === alert.basis && row.message);
      return {
        alert,
        fingerprint,
        readAt: row?.readAt ?? null,
        message: useSaved ? row!.message : alert.message,
      };
    }),
  };
}

export async function saveDiagnostic(
  user: Pick<CurrentUser, "organizationId" | "role" | "assignedSiteId">,
  report: HealthReport,
) {
  for (const alert of report.alerts) {
    const fingerprint = alertFingerprint(alert);
    await prisma.aiAlert.upsert({
      where: { organizationId_fingerprint: { organizationId: user.organizationId, fingerprint } },
      create: {
        kind: alert.kind === "CAPACITY_WARNING" ? AiAlertKind.CAPACITY_WARNING : AiAlertKind.CLIENT_ISSUE,
        fingerprint,
        basis: alert.basis,
        enhanced: true,
        title: alert.title,
        message: alert.message,
        deviceModel: alert.kind === "CLIENT_ISSUE" ? alert.deviceModel : null,
        macAddress: alert.kind === "CLIENT_ISSUE" ? alert.macAddress : null,
        ipAddress: alert.kind === "CLIENT_ISSUE" ? alert.ipAddress : null,
        organizationId: user.organizationId,
        siteId: alert.siteId,
      },
      update: {
        basis: alert.basis,
        enhanced: true,
        title: alert.title,
        message: alert.message,
        deviceModel: alert.kind === "CLIENT_ISSUE" ? alert.deviceModel : null,
        macAddress: alert.kind === "CLIENT_ISSUE" ? alert.macAddress : null,
        ipAddress: alert.kind === "CLIENT_ISSUE" ? alert.ipAddress : null,
        siteId: alert.siteId,
      },
    });
  }
  return report;
}

export async function runDiagnostic(user: Pick<CurrentUser, "organizationId" | "role" | "assignedSiteId">) {
  const report = await loadHealthReport(user);
  const narrated = await narrateReport(report, await getLocale());
  if (narrated.alerts.length > 0) {
    await saveDiagnostic(user, narrated);
  }
  return narrated;
}
