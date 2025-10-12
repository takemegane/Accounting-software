import { NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { getBusinessInvitations } from "@/lib/invitation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { businessId } = await getTenantContext();

    const invitations = await getBusinessInvitations(businessId);

    return NextResponse.json({
      invitations: invitations.map((inv) => ({
        id: inv.id,
        email: inv.email,
        role: inv.role,
        status: inv.status,
        expiresAt: inv.expiresAt,
        createdAt: inv.createdAt,
        createdBy: {
          id: inv.createdBy.id,
          clerkUserId: inv.createdBy.clerkUserId,
        },
      })),
    });
  } catch (error: unknown) {
    console.error("Error fetching invitations:", error);
    const message =
      error instanceof Error
        ? error.message
        : "招待一覧の取得に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
