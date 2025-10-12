import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { updateMemberRole, removeMember } from "@/lib/invitation";

export const dynamic = "force-dynamic";

// Update member role
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await getTenantContext();
    const body = await req.json();
    const { role } = body;

    if (!role) {
      return NextResponse.json(
        { error: "ロールは必須です" },
        { status: 400 }
      );
    }

    const validRoles = ["owner", "admin", "member"];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: "無効なロールです" },
        { status: 400 }
      );
    }

    const member = await updateMemberRole(params.id, role);

    return NextResponse.json({
      success: true,
      member: {
        id: member.id,
        role: member.role,
      },
    });
  } catch (error: unknown) {
    console.error("Error updating member role:", error);
    const message =
      error instanceof Error
        ? error.message
        : "メンバーロールの更新に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Remove member
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await getTenantContext();

    await removeMember(params.id);

    return NextResponse.json({
      success: true,
      message: "メンバーを削除しました",
    });
  } catch (error: unknown) {
    console.error("Error removing member:", error);
    const message =
      error instanceof Error ? error.message : "メンバーの削除に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
