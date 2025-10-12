/**
 * Manual test script for invitation functionality
 * Run with: npx tsx scripts/test-invitation.ts
 */

import { prisma } from "../lib/prisma";
import { createInvitation, acceptInvitation, getBusinessInvitations } from "../lib/invitation";
import { generateUniqueSlug } from "../lib/slug";

async function testInvitations() {
  console.log("🧪 Testing invitation functionality...\n");

  try {
    // 1. Setup: Create demo user and business
    console.log("1️⃣ Setting up test data...");
    const slug = await generateUniqueSlug("Test Business");

    let userProfile = await prisma.userProfile.findUnique({
      where: { clerkUserId: "demo-user" },
    });

    if (!userProfile) {
      const business = await prisma.business.create({
        data: {
          name: "Test Business",
          slug: slug,
        },
      });

      userProfile = await prisma.userProfile.create({
        data: {
          clerkUserId: "demo-user",
          activeBusinessId: business.id,
        },
      });

      await prisma.businessMembership.create({
        data: {
          businessId: business.id,
          userId: userProfile.id,
          role: "owner",
        },
      });

      console.log("✅ Created demo user and business");
    } else {
      console.log("✅ Demo user already exists");
    }

    const activeBusiness = await prisma.business.findUnique({
      where: { id: userProfile.activeBusinessId! },
    });

    if (!activeBusiness) {
      throw new Error("Active business not found");
    }

    console.log(`   User: ${userProfile.clerkUserId}`);
    console.log(`   Business: ${activeBusiness.name} (${activeBusiness.slug})\n`);

    // 2. Test: Create invitation
    console.log("2️⃣ Creating invitation...");
    const invitation = await createInvitation({
      businessId: activeBusiness.id,
      email: "test@example.com",
      role: "member",
      createdById: userProfile.id,
    });

    console.log("✅ Invitation created successfully");
    console.log(`   ID: ${invitation.id}`);
    console.log(`   Email: ${invitation.email}`);
    console.log(`   Token: ${invitation.token}`);
    console.log(`   Status: ${invitation.status}`);
    console.log(`   Expires: ${invitation.expiresAt}\n`);

    // 3. Test: List invitations
    console.log("3️⃣ Fetching business invitations...");
    const invitations = await getBusinessInvitations(activeBusiness.id);
    console.log(`✅ Found ${invitations.length} invitation(s)\n`);

    // 4. Test: Create second user profile (simulating invitation recipient)
    console.log("4️⃣ Creating second user (invitation recipient)...");
    let inviteeProfile = await prisma.userProfile.findUnique({
      where: { clerkUserId: "demo-user-2" },
    });

    if (!inviteeProfile) {
      inviteeProfile = await prisma.userProfile.create({
        data: {
          clerkUserId: "demo-user-2",
        },
      });
      console.log("✅ Created second user profile");
    } else {
      console.log("✅ Second user profile already exists");
    }
    console.log(`   User: ${inviteeProfile.clerkUserId}\n`);

    // 5. Test: Accept invitation
    console.log("5️⃣ Accepting invitation...");
    const acceptedBusiness = await acceptInvitation(invitation.token, inviteeProfile.id);
    console.log("✅ Invitation accepted successfully");
    console.log(`   Business: ${acceptedBusiness.name}`);
    console.log(`   Slug: ${acceptedBusiness.slug}\n`);

    // 6. Verify: Check membership was created
    console.log("6️⃣ Verifying membership...");
    const membership = await prisma.businessMembership.findFirst({
      where: {
        businessId: activeBusiness.id,
        userId: inviteeProfile.id,
      },
    });

    if (membership) {
      console.log("✅ Membership created successfully");
      console.log(`   Role: ${membership.role}\n`);
    } else {
      throw new Error("Membership not found");
    }

    // 7. Verify: Check invitation status
    console.log("7️⃣ Verifying invitation status...");
    const updatedInvitation = await prisma.businessInvitation.findUnique({
      where: { id: invitation.id },
    });

    if (updatedInvitation?.status === "ACCEPTED") {
      console.log("✅ Invitation status updated to ACCEPTED\n");
    } else {
      throw new Error(`Unexpected status: ${updatedInvitation?.status}`);
    }

    console.log("🎉 All tests passed!\n");

  } catch (error) {
    console.error("❌ Test failed:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

testInvitations();
