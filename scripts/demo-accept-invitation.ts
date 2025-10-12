/**
 * Interactive script to accept the latest invitation as a new user
 * Run with: npx tsx scripts/demo-accept-invitation.ts
 */

import { prisma } from "../lib/prisma";
import { acceptInvitation } from "../lib/invitation";

async function demoAcceptInvitation() {
  console.log("🎭 Demo Mode: Accept Latest Invitation\n");

  try {
    // 1. Get latest pending invitation
    console.log("1️⃣ Finding latest pending invitation...");
    const invitation = await prisma.businessInvitation.findFirst({
      where: {
        status: "PENDING",
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        business: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!invitation) {
      console.log("❌ No pending invitations found.");
      console.log("\nTo create an invitation:");
      console.log("  1. Go to http://localhost:3000/settings");
      console.log("  2. Click 'チーム' tab");
      console.log("  3. Enter email and click '招待'\n");
      return;
    }

    console.log(`✅ Found invitation:`);
    console.log(`   Email: ${invitation.email}`);
    console.log(`   Business: ${invitation.business.name}`);
    console.log(`   Role: ${invitation.role}`);
    console.log(`   Token: ${invitation.token}\n`);

    // 2. Create a new user (demo-user-2, demo-user-3, etc.)
    console.log("2️⃣ Creating new test user...");

    // Find next available demo user number
    let userNumber = 2;
    let newUserId = `demo-user-${userNumber}`;

    while (await prisma.userProfile.findUnique({ where: { clerkUserId: newUserId } })) {
      userNumber++;
      newUserId = `demo-user-${userNumber}`;
    }

    const userProfile = await prisma.userProfile.create({
      data: {
        clerkUserId: newUserId,
      },
    });
    console.log(`✅ Created user: ${newUserId}\n`);

    // 3. Accept invitation
    console.log("3️⃣ Accepting invitation...");
    const business = await acceptInvitation(invitation.token, userProfile.id);
    console.log(`✅ Invitation accepted!`);
    console.log(`   ${newUserId} is now a ${invitation.role} of ${business.name}\n`);

    // 4. Set as active business
    await prisma.userProfile.update({
      where: { id: userProfile.id },
      data: { activeBusinessId: business.id },
    });

    // 5. Show summary
    console.log("📊 Summary:");
    console.log(`   User: ${newUserId}`);
    console.log(`   Business: ${business.name}`);
    console.log(`   Role: ${invitation.role}`);
    console.log(`   Invitation URL: http://localhost:3000/accept-invitation?token=${invitation.token}\n`);

    // 6. Show current members
    console.log("4️⃣ Current business members:");
    const members = await prisma.businessMembership.findMany({
      where: { businessId: business.id },
      include: {
        user: true,
      },
    });

    members.forEach((member, index) => {
      console.log(`   ${index + 1}. ${member.user.clerkUserId} (${member.role})`);
    });
    console.log("");

    console.log("🎉 Success! The invitation has been accepted.\n");
    console.log("Note: In the browser, you're still logged in as 'demo-user'.");
    console.log("This script simulates a different user accepting the invitation.\n");

  } catch (error) {
    console.error("❌ Error:", error instanceof Error ? error.message : error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

demoAcceptInvitation();
