import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { createInvitation } from "@/lib/invitation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { businessId, userId } = await getTenantContext();
    const body = await req.json();

    const { email, role = "member" } = body;

    if (!email) {
      return NextResponse.json(
        { error: "メールアドレスは必須です" },
        { status: 400 }
      );
    }

    // Validate role
    const validRoles = ["owner", "admin", "member"];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: "無効なロールです" },
        { status: 400 }
      );
    }

    const invitation = await createInvitation({
      businessId,
      email,
      role,
      createdById: userId,
    });

    // Generate invitation URL
    const invitationUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/accept-invitation?token=${invitation.token}`;

    return NextResponse.json({
      success: true,
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expiresAt,
        invitationUrl,
      },
    });
  } catch (error: unknown) {
    console.error("Error creating invitation:", error);
    const message =
      error instanceof Error ? error.message : "招待の作成に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
