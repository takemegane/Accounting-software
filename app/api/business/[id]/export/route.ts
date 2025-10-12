import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBusinessContext } from "@/lib/business-context";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { userProfile } = await getBusinessContext();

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

    // 2. 事業データを取得（削除済みも含む）
    const business = await prisma.business.findUnique({
      where: { id: params.id },
    });

    if (!business) {
      return NextResponse.json(
        { error: "事業が見つかりません" },
        { status: 404 }
      );
    }

    // 3. 関連データをすべて取得
    const [accounts, journalEntries, transactions, accountBalances, closingPeriods, memberships] =
      await Promise.all([
        prisma.account.findMany({
          where: { businessId: params.id },
          include: { taxCategory: true },
        }),
        prisma.journalEntry.findMany({
          where: { businessId: params.id },
          include: {
            lines: {
              include: { taxCategory: true },
            },
          },
          orderBy: { entryDate: "asc" },
        }),
        prisma.transaction.findMany({
          where: { businessId: params.id },
          orderBy: { transactionDate: "asc" },
        }),
        prisma.accountBalance.findMany({
          where: { businessId: params.id },
        }),
        prisma.closingPeriod.findMany({
          where: { businessId: params.id },
          orderBy: { startDate: "asc" },
        }),
        prisma.businessMembership.findMany({
          where: { businessId: params.id },
          include: { user: true },
        }),
      ]);

    // 4. エクスポートデータを構築
    const exportData = {
      version: "1.0.0",
      exportedAt: new Date().toISOString(),
      business: {
        name: business.name,
        taxPreference: business.taxPreference,
        vatPayableAccountId: business.vatPayableAccountId,
        vatReceivableAccountId: business.vatReceivableAccountId,
        fiscalYearStartMonth: business.fiscalYearStartMonth,
        createdAt: business.createdAt,
      },
      accounts: accounts.map((account) => ({
        code: account.code,
        name: account.name,
        type: account.type,
        taxCategoryCode: account.taxCategory.code,
        isActive: account.isActive,
      })),
      journalEntries: journalEntries.map((entry) => ({
        entryDate: entry.entryDate,
        description: entry.description,
        status: entry.status,
        lines: entry.lines.map((line) => ({
          lineNumber: line.lineNumber,
          accountCode: accounts.find((a) => a.id === line.accountId)?.code,
          debit: line.debit,
          credit: line.credit,
          taxCategoryCode: line.taxCategory?.code,
          memo: line.memo,
        })),
      })),
      transactions: transactions.map((transaction) => ({
        source: transaction.source,
        sourceReference: transaction.sourceReference,
        transactionDate: transaction.transactionDate,
        amount: transaction.amount,
        description: transaction.description,
        counterparty: transaction.counterparty,
        status: transaction.status,
        rawLine: transaction.rawLine,
      })),
      accountBalances: accountBalances.map((balance) => ({
        accountCode: accounts.find((a) => a.id === balance.accountId)?.code,
        amount: balance.amount,
      })),
      closingPeriods: closingPeriods.map((period) => ({
        periodType: period.periodType,
        startDate: period.startDate,
        endDate: period.endDate,
        status: period.status,
        closedAt: period.closedAt,
        reopenedAt: period.reopenedAt,
        notes: period.notes,
      })),
      memberships: memberships.map((membership) => ({
        role: membership.role,
        userClerkId: membership.user.clerkUserId,
      })),
    };

    // 5. JSONファイルとして返す
    const fileName = `${business.name.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date().toISOString().split("T")[0]}.json`;

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (error: any) {
    console.error("Export business error:", error);
    return NextResponse.json(
      { error: "事業のエクスポートに失敗しました" },
      { status: 500 }
    );
  }
}
