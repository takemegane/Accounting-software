import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBusinessContext } from "@/lib/business-context";

export async function GET() {
  try {
    const { userProfile } = await getBusinessContext();

    // 削除済みの事業を取得
    const archivedMemberships = await prisma.businessMembership.findMany({
      where: {
        userId: userProfile.id,
        business: {
          status: "ARCHIVED",
        },
      },
      include: {
        business: true,
      },
      orderBy: {
        business: {
          deletedAt: "desc",
        },
      },
    });

    const archivedBusinesses = archivedMemberships.map((membership) => ({
      id: membership.business.id,
      name: membership.business.name,
      role: membership.role,
      deletedAt: membership.business.deletedAt,
      deletedBy: membership.business.deletedBy,
      version: membership.business.version,
    }));

    return NextResponse.json(archivedBusinesses);
  } catch (error: any) {
    console.error("Get archived businesses error:", error);
    return NextResponse.json(
      { error: "削除済み事業の取得に失敗しました" },
      { status: 500 }
    );
  }
}
