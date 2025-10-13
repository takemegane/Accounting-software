# 変更履歴

## 2025-10-12 - ダッシュボードデータ整合性の向上

### 🔧 改善

- `/api/dashboard/summary` に `force-dynamic` / `no-store` を設定し、本番環境でも常に最新集計を返すように変更しました。（`app/api/dashboard/summary/route.ts`）
- 同 API で当月の借方・貸方合計を返すよう拡張し、試算表サマリーと KPI が同じデータソースを見るようにしました。（`app/api/dashboard/summary/route.ts`）
- ダッシュボードの KPI と試算表サマリーが共通フック経由で同一クエリを参照するようリファクタリングしました。（`components/use-dashboard-summary.tsx`, `components/dashboard-kpi.tsx`, `components/current-period-summary.tsx`）

### ✅ 検証結果
- `npm run lint`

**作業実施日:** 2025年10月12日

## 2025-10-11 - 事業削除・復元機能の実装

### ✨ 新機能

#### 1. ソフトデリート機能
**実装内容:**
- Business テーブルに `status`, `deletedAt`, `deletedBy`, `version` フィールドを追加
- BusinessStatus enum (ACTIVE/ARCHIVED) を追加
- 楽観的ロック機能の実装

**変更ファイル:**
- `prisma/schema.prisma` - スキーマ更新
- `prisma/migrations/20251011121540_add_business_soft_delete/` - マイグレーション

#### 2. 事業削除機能
**実装内容:**
- 削除 API エンドポイント (`POST /api/business/[id]/archive`)
- 削除確認ダイアログ（事業名入力による確認）
- アクティブな事業が削除された場合の自動切り替え

**変更ファイル:**
- `app/api/business/[id]/archive/route.ts` - 削除 API
- `components/delete-business-dialog.tsx` - 削除ダイアログ
- `components/business-settings.tsx` - 削除ボタン統合

#### 3. 事業復元機能
**実装内容:**
- 復元 API エンドポイント (`POST /api/business/[id]/restore`)
- 削除済み事業一覧 API (`GET /api/business/archives`)
- 削除済み事業管理 UI（設定ページに新規タブ追加）

**変更ファイル:**
- `app/api/business/[id]/restore/route.ts` - 復元 API
- `app/api/business/archives/route.ts` - 削除済み事業一覧 API
- `components/archived-businesses.tsx` - 削除済み事業コンポーネント
- `app/settings/page.tsx` - 削除済み事業タブ追加

#### 4. 既存コードの修正
**実装内容:**
- アクティブな事業のみを表示するようフィルタリング
- Business API が version フィールドを返すよう修正
- UserProfile.activeBusiness に `onDelete: SetNull` を追加

**変更ファイル:**
- `lib/business-context.ts` - ACTIVE 事業のみを取得
- `app/api/business/route.ts` - version フィールド追加、ACTIVE フィルタ

### 🔒 セキュリティ
- 削除・復元操作は所有者のみ実行可能
- 楽観的ロックによる同時編集競合の防止
- 削除確認に事業名入力を要求

### ✅ 検証結果
- TypeScript コンパイルエラーなし
- 開発サーバー正常起動
- マイグレーション成功

**作業実施日:** 2025年10月11日

## 2025-10-07 - 消費税計算ロジックの修正とバグフィックス

### 🔴 重大なバグ修正

#### 1. 消費税計算ロジックの不正確な内訳計算
**ファイル:** `lib/tax-helpers.ts:165, 180`

**問題:**
税抜経理モードで税込金額から消費税を逆算する際、税抜金額と消費税の内訳が不正確でした。

**修正前:**
```typescript
const taxAmount = Math.floor(taxInclusiveAmount * effectiveRate / (1 + effectiveRate));
const taxExclusiveAmount = taxInclusiveAmount - taxAmount;
```

**修正後:**
```typescript
const taxExclusiveAmount = Math.round(taxInclusiveAmount / (1 + effectiveRate));
const taxAmount = taxInclusiveAmount - taxExclusiveAmount;
```

**影響:**
- 税込11,000円 → 修正前: 税抜10,001円 + 税999円 → 修正後: 税抜10,000円 + 税1,000円 ✓
- 税込5,500円 → 修正前: 税抜5,001円 + 税499円 → 修正後: 税抜5,000円 + 税500円 ✓
- 税込1,100,000円 → 修正前: 税抜1,000,001円 + 税99,999円 → 修正後: 税抜1,000,000円 + 税100,000円 ✓

### 🔧 その他の修正

#### 2. Account API の型エラー修正
**ファイル:** `app/api/accounts/[id]/route.ts`

#### 3. TypeScript設定の改善
**ファイル:** `tsconfig.json` - scriptsフォルダを除外

#### 4. データベースのリセット
修正前のバグのあるロジックで作成された不整合データを削除

#### 5. シード機能の追加
**ファイル:** `prisma/seed.ts` - 税区分の初期データ作成

### ✅ 検証結果
- ビルド成功
- 全テスト合格
- 開発サーバー正常動作

**作業実施日:** 2025年10月7日
