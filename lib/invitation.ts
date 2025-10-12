import { prisma } from "@/lib/prisma";
import crypto from "crypto";

/**
 * Generate a secure random token for invitation
 */
export function generateInvitationToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Create a new business invitation
 */
export async function createInvitation({
  businessId,
  email,
  role,
  createdById,
}: {
  businessId: string;
  email: string;
  role: string;
  createdById: string;
}) {
  // Check if user is already a member
  const existingMember = await prisma.businessMembership.findFirst({
    where: {
      businessId,
      user: {
        clerkUserId: email, // In demo mode, clerkUserId might match email
      },
    },
  });

  if (existingMember) {
    throw new Error("このユーザーは既にメンバーです");
  }

  // Check for existing pending invitation
  const existingInvitation = await prisma.businessInvitation.findFirst({
    where: {
      businessId,
      email,
      status: "PENDING",
    },
  });

  if (existingInvitation) {
    throw new Error("このメールアドレスには既に招待を送信済みです");
  }

  // Create invitation
  const token = generateInvitationToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

  const invitation = await prisma.businessInvitation.create({
    data: {
      businessId,
      email,
      role,
      token,
      expiresAt,
      createdById,
    },
    include: {
      business: true,
      createdBy: true,
    },
  });

  return invitation;
}

/**
 * Get invitation by token
 */
export async function getInvitationByToken(token: string) {
  const invitation = await prisma.businessInvitation.findUnique({
    where: { token },
    include: {
      business: true,
      createdBy: true,
    },
  });

  if (!invitation) {
    throw new Error("招待が見つかりません");
  }

  if (invitation.status !== "PENDING") {
    throw new Error("この招待は既に使用されているか、無効化されています");
  }

  if (new Date() > invitation.expiresAt) {
    // Mark as expired
    await prisma.businessInvitation.update({
      where: { id: invitation.id },
      data: { status: "EXPIRED" },
    });
    throw new Error("この招待は期限切れです");
  }

  return invitation;
}

/**
 * Accept an invitation
 */
export async function acceptInvitation(token: string, userProfileId: string) {
  const invitation = await getInvitationByToken(token);

  // Check if user is already a member
  const existingMember = await prisma.businessMembership.findFirst({
    where: {
      businessId: invitation.businessId,
      userId: userProfileId,
    },
  });

  if (existingMember) {
    throw new Error("既にこの事業のメンバーです");
  }

  // Create membership and mark invitation as accepted
  await prisma.$transaction([
    prisma.businessMembership.create({
      data: {
        businessId: invitation.businessId,
        userId: userProfileId,
        role: invitation.role,
      },
    }),
    prisma.businessInvitation.update({
      where: { id: invitation.id },
      data: { status: "ACCEPTED" },
    }),
  ]);

  return invitation.business;
}

/**
 * Revoke an invitation
 */
export async function revokeInvitation(invitationId: string) {
  await prisma.businessInvitation.update({
    where: { id: invitationId },
    data: { status: "REVOKED" },
  });
}

/**
 * Get all invitations for a business
 */
export async function getBusinessInvitations(businessId: string) {
  return prisma.businessInvitation.findMany({
    where: {
      businessId,
      status: {
        in: ["PENDING", "ACCEPTED"],
      },
    },
    include: {
      createdBy: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

/**
 * Get all members of a business
 */
export async function getBusinessMembers(businessId: string) {
  return prisma.businessMembership.findMany({
    where: {
      businessId,
    },
    include: {
      user: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}

/**
 * Update member role
 */
export async function updateMemberRole(
  membershipId: string,
  newRole: string
) {
  return prisma.businessMembership.update({
    where: { id: membershipId },
    data: { role: newRole },
  });
}

/**
 * Remove member from business
 */
export async function removeMember(membershipId: string) {
  await prisma.businessMembership.delete({
    where: { id: membershipId },
  });
}
