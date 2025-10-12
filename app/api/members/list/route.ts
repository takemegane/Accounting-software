import { NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { getBusinessMembers } from "@/lib/invitation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { businessId } = await getTenantContext();

    const members = await getBusinessMembers(businessId);

    return NextResponse.json({
      members: members.map((member) => ({
        id: member.id,
        role: member.role,
        createdAt: member.createdAt,
        user: {
          id: member.user.id,
          clerkUserId: member.user.clerkUserId,
        },
      })),
    });
  } catch (error: unknown) {
    console.error("Error fetching members:", error);
    const message =
      error instanceof Error
        ? error.message
        : "メンバー一覧の取得に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
