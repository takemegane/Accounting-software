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

    // 2. アーカイブ実行（楽観的ロック）
    const archivedBusiness = await prisma.business.update({
      where: {
        id: params.id,
        version: version,
        status: "ACTIVE",
      },
      data: {
        status: "ARCHIVED",
        deletedAt: new Date(),
        deletedBy: userProfile.clerkUserId,
        version: { increment: 1 },
      },
    });

    // 3. アクティブな事業が削除された場合、別の事業に切り替え
    if (userProfile.activeBusinessId === params.id) {
      const otherMembership = await prisma.businessMembership.findFirst({
        where: {
          userId: userProfile.id,
          businessId: { not: params.id },
          business: { status: "ACTIVE" },
        },
        include: { business: true },
      });

      if (otherMembership) {
        await prisma.userProfile.update({
          where: { id: userProfile.id },
          data: { activeBusinessId: otherMembership.businessId },
        });
      } else {
        // アクティブな事業がない場合は null に設定
        await prisma.userProfile.update({
          where: { id: userProfile.id },
          data: { activeBusinessId: null },
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `事業「${archivedBusiness.name}」を削除しました`,
      business: archivedBusiness,
    });
  } catch (error: any) {
    console.error("Archive business error:", error);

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
      { error: "事業の削除に失敗しました" },
      { status: 500 }
    );
  }
}
