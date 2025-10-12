/**
 * List all pending invitations with their URLs
 * Run with: npx tsx scripts/list-invitations.ts
 */

import { prisma } from "../lib/prisma";

async function listInvitations() {
  console.log("📧 Pending Invitations\n");

  try {
    const invitations = await prisma.businessInvitation.findMany({
      where: {
        status: "PENDING",
        expiresAt: {
          gt: new Date(), // Not expired
        },
      },
      include: {
        business: true,
        createdBy: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (invitations.length === 0) {
      console.log("No pending invitations found.\n");
      return;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    invitations.forEach((inv, index) => {
      console.log(`${index + 1}. ${inv.email}`);
      console.log(`   Business: ${inv.business.name}`);
      console.log(`   Role: ${inv.role}`);
      console.log(`   Expires: ${inv.expiresAt.toLocaleString()}`);
      console.log(`   URL: ${appUrl}/accept-invitation?token=${inv.token}`);
      console.log("");
    });

    console.log(`Total: ${invitations.length} invitation(s)\n`);
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

listInvitations();
