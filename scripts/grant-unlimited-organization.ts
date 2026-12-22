/**
 * Grants unlimited SaaS access to a tenant owner by email (no monthly plan / expiry).
 *
 * Usage: npx tsx scripts/grant-unlimited-organization.ts abdulrazaqjafar66@gmail.com
 */
import { PrismaClient, SubscriptionStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] ?? "").trim().toLowerCase();
  if (!email) {
    console.error("Usage: npx tsx scripts/grant-unlimited-organization.ts <owner-email>");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, organizationId: true, role: true },
  });
  if (!user) {
    console.error(`No user found for email: ${email}`);
    process.exit(1);
  }

  await prisma.organization.update({
    where: { id: user.organizationId },
    data: {
      subscriptionUnlimited: true,
      subscriptionStatus: SubscriptionStatus.ACTIVE,
      subscriptionEndsAt: null,
    },
  });

  console.log(`Organization ${user.organizationId} is now unlimited for owner ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());