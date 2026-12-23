/**
 * Ensures the platform super-admin user exists and matches ADMIN_EMAIL / NEW_ADMIN_PASS.
 * Super-admin UI access still requires ADMIN_EMAIL on the server to match at login.
 *
 * Usage: npx tsx scripts/ensure-platform-admin.ts
 */
import { hash } from "bcryptjs";
import { PrismaClient, Role, SubscriptionStatus } from "@prisma/client";

const prisma = new PrismaClient();
const TRIAL_MS = 7 * 24 * 60 * 60 * 1000;

function trialEndsAtFrom(start: Date) {
  return new Date(start.getTime() + TRIAL_MS);
}

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.NEW_ADMIN_PASS?.trim() ?? "";

  if (!email) {
    console.error("ADMIN_EMAIL is missing in .env");
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error("NEW_ADMIN_PASS must be set in .env (min 8 characters).");
    process.exit(1);
  }

  const passwordHash = await hash(password, 12);
  const now = new Date();
  const existing = await prisma.user.findUnique({ where: { email } });

  const orgSubscription = {
    name: "BandoSpot Platform",
    subscriptionUnlimited: true,
    subscriptionStatus: SubscriptionStatus.ACTIVE,
    subscriptionEndsAt: null,
    subscriptionPlan: null,
  };

  if (existing) {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: existing.id },
        data: { passwordHash, role: Role.TENANT_OWNER },
      }),
      prisma.organization.update({
        where: { id: existing.organizationId },
        data: orgSubscription,
      }),
    ]);
    console.log(`Updated platform admin + exempt org subscription: ${email}`);
    return;
  }

  await prisma.user.create({
    data: {
      name: "BandoSpot Super Admin",
      email,
      passwordHash,
      role: Role.TENANT_OWNER,
      organization: {
        create: {
          ...orgSubscription,
          trialEndsAt: trialEndsAtFrom(now),
        },
      },
    },
  });
  console.log(`Created platform admin user: ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());