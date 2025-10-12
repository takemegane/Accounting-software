import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBusinessContext } from "@/lib/business-context";
import { generateUniqueSlug } from "@/lib/slug";

type ImportData = {
  version: string;
  exportedAt: string;
  business: {
    name: string;
    taxPreference: string;
    vatPayableAccountId?: string | null;
    vatReceivableAccountId?: string | null;
    fiscalYearStartMonth: number;
  };
  accounts: Array<{
    code: string;
    name: string;
    type: string;
    taxCategoryCode: string;
    isActive: boolean;
  }>;
  journalEntries: Array<{
    entryDate: string;
    description: string;
    status: string;
    lines: Array<{
      lineNumber: number;
      accountCode: string;
      debit: number;
      credit: number;
      taxCategoryCode?: string;
      memo?: string;
    }>;
  }>;
  transactions: Array<{
    source: string;
    sourceReference?: string;
    transactionDate: string;
    amount: number;
    description?: string;
    counterparty?: string;
    status: string;
    rawLine?: string;
  }>;
  accountBalances: Array<{
    accountCode: string;
    amount: number;
  }>;
  closingPeriods: Array<{
    periodType: string;
    startDate: string;
    endDate: string;
    status: string;
    closedAt?: string;
    reopenedAt?: string;
    notes?: string;
  }>;
};

export async function POST(request: Request) {
  try {
    const { userProfile } = await getBusinessContext();
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "ファイルが選択されていません" },
        { status: 400 }
      );
    }

    // 1. ファイル内容を読み込み
    const text = await file.text();
    let importData: ImportData;

    try {
      importData = JSON.parse(text);
    } catch (error) {
      return NextResponse.json(
        { error: "JSONファイルの形式が正しくありません" },
        { status: 400 }
      );
    }

    // 2. バージョンチェック
    if (!importData.version || importData.version !== "1.0.0") {
      return NextResponse.json(
        { error: "サポートされていないバージョンです" },
        { status: 400 }
      );
    }

    // 3. 必須フィールドチェック
    if (!importData.business || !importData.accounts) {
      return NextResponse.json(
        { error: "データ構造が正しくありません" },
        { status: 400 }
      );
    }

    // 4. トランザクション内でインポート実行
    const businessName = importData.business.name + " (インポート)";
    const slug = await generateUniqueSlug(businessName);

    const result = await prisma.$transaction(async (tx) => {
      // 4-1. 新規事業を作成
      const business = await tx.business.create({
        data: {
          name: businessName,
          slug: slug,
          taxPreference: importData.business.taxPreference,
          fiscalYearStartMonth: importData.business.fiscalYearStartMonth,
        },
      });

      // 4-2. メンバーシップ作成（現在のユーザーをオーナーに）
      await tx.businessMembership.create({
        data: {
          businessId: business.id,
          userId: userProfile.id,
          role: "owner",
        },
      });

      // 4-3. 勘定科目をインポート
      const accountMap = new Map<string, string>(); // 旧code → 新ID
      for (const account of importData.accounts) {
        // 税区分を取得
        const taxCategory = await tx.taxCategory.findUnique({
          where: { code: account.taxCategoryCode },
        });

        if (!taxCategory) {
          throw new Error(
            `税区分が見つかりません: ${account.taxCategoryCode}`
          );
        }

        const createdAccount = await tx.account.create({
          data: {
            businessId: business.id,
            code: account.code,
            name: account.name,
            type: account.type,
            taxCategoryId: taxCategory.id,
            isActive: account.isActive,
          },
        });

        accountMap.set(account.code, createdAccount.id);
      }

      // 4-4. 仕訳をインポート
      if (importData.journalEntries) {
        for (const entry of importData.journalEntries) {
          const journalEntry = await tx.journalEntry.create({
            data: {
              businessId: business.id,
              entryDate: new Date(entry.entryDate),
              description: entry.description,
              status: entry.status,
            },
          });

          for (const line of entry.lines) {
            const accountId = accountMap.get(line.accountCode);
            if (!accountId) {
              throw new Error(
                `勘定科目が見つかりません: ${line.accountCode}`
              );
            }

            let taxCategoryId: string | null = null;
            if (line.taxCategoryCode) {
              const taxCategory = await tx.taxCategory.findUnique({
                where: { code: line.taxCategoryCode },
              });
              taxCategoryId = taxCategory?.id || null;
            }

            await tx.journalEntryLine.create({
              data: {
                journalEntryId: journalEntry.id,
                lineNumber: line.lineNumber,
                accountId: accountId,
                debit: line.debit,
                credit: line.credit,
                taxCategoryId: taxCategoryId,
                memo: line.memo,
              },
            });
          }
        }
      }

      // 4-5. 取引をインポート
      if (importData.transactions) {
        for (const transaction of importData.transactions) {
          await tx.transaction.create({
            data: {
              businessId: business.id,
              source: transaction.source,
              sourceReference: transaction.sourceReference,
              transactionDate: new Date(transaction.transactionDate),
              amount: transaction.amount,
              description: transaction.description,
              counterparty: transaction.counterparty,
              status: transaction.status,
              rawLine: transaction.rawLine,
            },
          });
        }
      }

      // 4-6. 期首残高をインポート
      if (importData.accountBalances) {
        for (const balance of importData.accountBalances) {
          const accountId = accountMap.get(balance.accountCode);
          if (accountId) {
            await tx.accountBalance.create({
              data: {
                businessId: business.id,
                accountId: accountId,
                amount: balance.amount,
              },
            });
          }
        }
      }

      // 4-7. 月次締めをインポート
      if (importData.closingPeriods) {
        for (const period of importData.closingPeriods) {
          await tx.closingPeriod.create({
            data: {
              businessId: business.id,
              periodType: period.periodType,
              startDate: new Date(period.startDate),
              endDate: new Date(period.endDate),
              status: period.status,
              closedAt: period.closedAt ? new Date(period.closedAt) : null,
              reopenedAt: period.reopenedAt
                ? new Date(period.reopenedAt)
                : null,
              notes: period.notes,
              closedById: period.closedAt ? userProfile.id : null,
              reopenedById: period.reopenedAt ? userProfile.id : null,
            },
          });
        }
      }

      return business;
    });

    // 5. アクティブな事業を切り替え
    await prisma.userProfile.update({
      where: { id: userProfile.id },
      data: { activeBusinessId: result.id },
    });

    return NextResponse.json({
      success: true,
      message: `事業「${result.name}」をインポートしました`,
      business: result,
    });
  } catch (error: any) {
    console.error("Import business error:", error);
    return NextResponse.json(
      { error: error.message || "事業のインポートに失敗しました" },
      { status: 500 }
    );
  }
}
