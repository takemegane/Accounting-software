import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBusinessContext } from "@/lib/business-context";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { userProfile } = await getBusinessContext();
    const body = await request.json();
    const { version } = body;

    // 1. 所有者チェック
    const membership = await prisma.businessMembership.findFirst({
      where: {
        businessId: params.id,
        userId: userProfile.id,
        role: "owner",
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "この操作を実行する権限がありません" },
        { status: 403 }
      );
    }

    // 2. 復元実行（楽観的ロック）
    const restoredBusiness = await prisma.business.update({
      where: {
        id: params.id,
        version: version,
        status: "ARCHIVED",
      },
      data: {
        status: "ACTIVE",
        deletedAt: null,
        deletedBy: null,
        version: { increment: 1 },
      },
    });

    return NextResponse.json({
      success: true,
      message: `事業「${restoredBusiness.name}」を復元しました`,
      business: restoredBusiness,
    });
  } catch (error: any) {
    console.error("Restore business error:", error);

    // バージョン不一致エラー
    if (error.code === "P2025") {
      return NextResponse.json(
        {
          error:
            "他のユーザーがこの事業を編集しました。ページを再読み込みしてください。",
          needsRefresh: true,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "事業の復元に失敗しました" },
      { status: 500 }
    );
  }
}
