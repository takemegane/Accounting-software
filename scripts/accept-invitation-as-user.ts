/**
 * Accept invitation as a specific user (for testing in demo mode)
 * Run with: npx tsx scripts/accept-invitation-as-user.ts <token> <userId>
 *
 * Example:
 *   npx tsx scripts/accept-invitation-as-user.ts abc123... demo-user-2
 */

import { prisma } from "../lib/prisma";
import { acceptInvitation, getInvitationByToken } from "../lib/invitation";

async function acceptInvitationAsUser(token: string, clerkUserId: string) {
  console.log("🔐 Accepting invitation as different user...\n");

  try {
    // 1. Verify invitation exists and is valid
    console.log("1️⃣ Verifying invitation...");
    const invitation = await getInvitationByToken(token);
    console.log(`✅ Invitation found for: ${invitation.email}`);
    console.log(`   Business: ${invitation.business.name}`);
    console.log(`   Role: ${invitation.role}\n`);

    // 2. Create or get user profile
    console.log(`2️⃣ Creating/getting user profile for: ${clerkUserId}`);
    let userProfile = await prisma.userProfile.findUnique({
      where: { clerkUserId },
    });

    if (!userProfile) {
      userProfile = await prisma.userProfile.create({
        data: { clerkUserId },
      });
      console.log(`✅ Created new user profile: ${clerkUserId}\n`);
    } else {
      console.log(`✅ User profile already exists: ${clerkUserId}\n`);
    }

    // 3. Check if user is already a member
    const existingMembership = await prisma.businessMembership.findFirst({
      where: {
        businessId: invitation.businessId,
        userId: userProfile.id,
      },
    });

    if (existingMembership) {
      console.log(`⚠️  User is already a member of this business`);
      console.log(`   Role: ${existingMembership.role}`);
      console.log(`   Joined: ${existingMembership.createdAt}\n`);
      return;
    }

    // 4. Accept invitation
    console.log("3️⃣ Accepting invitation...");
    const business = await acceptInvitation(token, userProfile.id);
    console.log(`✅ Invitation accepted successfully!`);
    console.log(`   Business: ${business.name}`);
    console.log(`   User is now a ${invitation.role}\n`);

    // 5. Set as active business
    console.log("4️⃣ Setting as active business...");
    await prisma.userProfile.update({
      where: { id: userProfile.id },
      data: { activeBusinessId: business.id },
    });
    console.log(`✅ Active business set\n`);

    console.log("🎉 Success! User can now access the business.\n");
  } catch (error) {
    console.error("❌ Error:", error instanceof Error ? error.message : error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Get command line arguments
const args = process.argv.slice(2);

if (args.length < 2) {
  console.error("Usage: npx tsx scripts/accept-invitation-as-user.ts <token> <userId>");
  console.error("\nExample:");
  console.error("  npx tsx scripts/accept-invitation-as-user.ts abc123... demo-user-2");
  console.error("\nTo list available invitations:");
  console.error("  npx tsx scripts/list-invitations.ts");
  process.exit(1);
}

const [token, userId] = args;
acceptInvitationAsUser(token, userId);
