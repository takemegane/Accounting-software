import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { revokeInvitation } from "@/lib/invitation";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await getTenantContext();

    await revokeInvitation(params.id);

    return NextResponse.json({
      success: true,
      message: "招待を無効化しました",
    });
  } catch (error: unknown) {
    console.error("Error revoking invitation:", error);
    const message =
      error instanceof Error ? error.message : "招待の無効化に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
