import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export type TenantContext = {
  businessId: string;
  userId: string;
};

/**
 * Get the current tenant context from Clerk auth or demo mode
 * Ensures user has access to the active business
 */
export async function getTenantContext(): Promise<TenantContext> {
  const hasClerk = Boolean(
    process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  );

  let clerkUserId: string | null = null;
  if (hasClerk) {
    const authResult = await auth();
    clerkUserId = authResult.userId;
  } else {
    clerkUserId = "demo-user";
  }

  if (!clerkUserId) {
    throw new Error("Unauthorized: No user ID found");
  }

  // Get user profile with active business
  const userProfile = await prisma.userProfile.findUnique({
    where: { clerkUserId },
    include: {
      activeBusiness: true,
    },
  });

  if (!userProfile) {
    throw new Error("User profile not found");
  }

  if (!userProfile.activeBusinessId) {
    throw new Error("No active business selected");
  }

  // Verify user has membership in active business
  const hasMembership = await prisma.businessMembership.findFirst({
    where: {
      businessId: userProfile.activeBusinessId,
      userId: userProfile.id,
    },
  });

  if (!hasMembership) {
    throw new Error("User does not have access to this business");
  }

  return {
    businessId: userProfile.activeBusinessId,
    userId: userProfile.id,
  };
}

/**
 * Get all businesses the user has access to
 */
export async function getUserBusinesses(clerkUserId: string) {
  const userProfile = await prisma.userProfile.findUnique({
    where: { clerkUserId },
    include: {
      memberships: {
        where: {
          business: {
            status: "ACTIVE",
          },
        },
        include: {
          business: true,
        },
      },
    },
  });

  if (!userProfile) {
    return [];
  }

  return userProfile.memberships.map((m) => m.business);
}

/**
 * Switch user's active business
 */
export async function switchActiveBusiness(
  clerkUserId: string,
  businessId: string
) {
  // Verify user has access to the business
  const userProfile = await prisma.userProfile.findUnique({
    where: { clerkUserId },
    include: {
      memberships: {
        where: { businessId },
      },
    },
  });

  if (!userProfile) {
    throw new Error("User profile not found");
  }

  if (userProfile.memberships.length === 0) {
    throw new Error("User does not have access to this business");
  }

  // Update active business
  await prisma.userProfile.update({
    where: { clerkUserId },
    data: { activeBusinessId: businessId },
  });

  return { success: true };
}
