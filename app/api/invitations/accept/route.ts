import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { acceptInvitation } from "@/lib/invitation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await getTenantContext();
    const body = await req.json();

    const { token } = body;

    if (!token) {
      return NextResponse.json(
        { error: "招待トークンは必須です" },
        { status: 400 }
      );
    }

    const business = await acceptInvitation(token, userId);

    return NextResponse.json({
      success: true,
      message: `事業「${business.name}」に参加しました`,
      business: {
        id: business.id,
        name: business.name,
        slug: business.slug,
      },
    });
  } catch (error: unknown) {
    console.error("Error accepting invitation:", error);
    const message =
      error instanceof Error ? error.message : "招待の受け入れに失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
