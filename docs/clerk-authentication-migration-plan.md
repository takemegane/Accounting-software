# Clerk認証導入の計画書

## 📋 概要

現在の問題：Vercelデプロイメント保護により、本番環境でAPIリクエストが正常に動作しない

長期的な解決策：Clerk認証を導入し、本格的なユーザー認証システムを構築する

作成日：2025-10-12

---

## 🔍 現状分析

### 現在のシステム

```typescript
// lib/business-context.ts
const hasClerk = Boolean(process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
if (hasClerk) {
  const authResult = await auth();
  userId = authResult.userId;
} else {
  userId = "demo-user";  // ← Clerk未設定の場合、全員がdemo-userとして扱われる
}
```

**特徴**:
- Clerk認証が設定されていない場合、全ユーザーが `demo-user` として認証される
- 認証なしで即座にアプリが使える
- セキュリティは Vercel のデプロイメント保護に依存

### 本番環境のデータベース状態

```
Business テーブル:
┌─────────────────────────────┬────────────────────┬────────────┐
│ id                          │ name               │ status     │
├─────────────────────────────┼────────────────────┼────────────┤
│ cmghde1gu002ny8jg84pwa47k   │ 元気マネジメント   │ ACTIVE     │
│ cmghddkb90000y8jg60zttiin   │ Demo Business      │ ARCHIVED   │
└─────────────────────────────┴────────────────────┴────────────┘

UserProfile テーブル:
┌─────────────────────────────┬─────────────┬─────────────────────────────┐
│ id                          │ clerkUserId │ activeBusinessId            │
├─────────────────────────────┼─────────────┼─────────────────────────────┤
│ cmghddkh20002y8jgg6c6vhoj   │ demo-user   │ cmghde1gu002ny8jg84pwa47k   │
└─────────────────────────────┴─────────────┴─────────────────────────────┘
```

すべてのデータが `demo-user` に紐付いている。

---

## ⚠️ Clerk認証導入の懸念点

### 1. 既存データとの互換性 🔴 高

**問題**:
- 現在のデータは `demo-user` というハードコードされたユーザーIDに紐付いている
- Clerk認証を有効にすると、実際のClerk IDは `user_2abc...` のような形式になる
- `demo-user` のデータは表示されなくなり、新しいユーザーとして空のアカウントから始まる

**影響範囲**:
- UserProfile レコード
- Business（2件）
- BusinessMembership
- 全仕訳データ
- 全取引データ
- 勘定科目、期首残高、月次締めなど

**解決策**:
1. **オプションA: データマイグレーション**
   ```typescript
   // demo-user → 実際のClerk IDに変換
   await prisma.userProfile.update({
     where: { clerkUserId: 'demo-user' },
     data: { clerkUserId: '<実際のClerkID>' }
   });
   ```

2. **オプションB: エクスポート→インポート**
   - Clerk設定前に全データをエクスポート
   - Clerk設定後に新しいユーザーでインポート
   - 既に実装済みのエクスポート/インポート機能を活用

**推奨**: オプションA（データマイグレーション）の方が確実で簡単

---

### 2. 開発環境とのズレ 🟡 中

**問題**:
- ローカル開発環境でClerk認証なしで開発してきた
- Clerk導入後は常にログインが必要になる

**解決策**:
```
開発環境（ローカル）: 開発用Clerkアプリ（Development）
本番環境（Vercel）  : 本番用Clerkアプリ（Production）
```

それぞれ異なるAPIキーを使用：

```env
# .env.local（ローカル開発）
CLERK_SECRET_KEY=sk_test_xxxxx
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx

# Vercel環境変数（本番）
CLERK_SECRET_KEY=sk_live_xxxxx
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx
```

**対応難易度**: 低

---

### 3. コストの発生 🟢 低

**Clerk料金プラン**:

| プラン | 月間アクティブユーザー（MAU） | 料金 |
|--------|------------------------------|------|
| Free   | 10,000まで                   | 無料 |
| Pro    | 10,000以上                   | $0.02/MAU |

**あなたのケース**:
- 個人利用 = 1ユーザー
- **完全に無料枠内** ✅

**将来のリスク**:
- 会社で使う場合、従業員数が10,000人を超えると課金
- 現実的には心配不要

**対応難易度**: なし（無料）

---

### 4. 認証フローの変更 🟡 中

**現在の体験**:
```
URL開く → すぐに使える（認証なし）
```

**Clerk導入後**:
```
URL開く → ログイン画面 → メール/パスワード入力 → 使える
```

**影響**:
- 毎回ログインが必要（セッション切れの場合）
- サインアップフローが必要
- パスワードリセット、メール認証などが必要

**軽減策**:
- Clerkのセッション期間を長めに設定（30日など）
- "Remember me" 機能を有効化
- ソーシャルログイン（Google、GitHubなど）を有効化

**対応難易度**: 低（Clerkが自動提供）

---

### 5. 複雑性の増加 🟡 中

**問題**:
- システムが外部サービス（Clerk）に依存する
- Clerkのサービスダウン時にログイン不可
- デバッグが複雑になる

**メリット**:
- ✅ 自前で認証システムを構築するよりは遥かに安全
- ✅ セキュリティのベストプラクティスが自動適用
- ✅ 多要素認証（MFA）などの高度な機能が簡単に追加可能
- ✅ パスワードリセット、メール確認などが自動
- ✅ ユーザー管理画面が提供される

**Clerkの信頼性**:
- 99.99% SLA（Pro以上）
- 大手企業も採用（GitBook、Vercelなど）
- セキュリティ監査済み

**対応難易度**: 低（メリットの方が大きい）

---

### 6. Vercelデプロイメント保護との関係 🟢 低

**整理**:

| 項目 | Vercelデプロイメント保護 | Clerk認証 |
|------|------------------------|-----------|
| 目的 | デプロイメント全体を保護 | アプリ内のユーザー管理 |
| 認証方法 | Vercelアカウント | アプリ独自の認証 |
| 用途 | 開発・プレビュー環境 | 本番運用 |

**対応**:
- Clerk導入後は、Vercelデプロイメント保護を**無効化すべき**
- 二重の認証は不要（ユーザー体験を悪化させる）

**対応難易度**: 低（単に無効化するだけ）

---

### 7. マイグレーション時のダウンタイム 🟡 中

**必要な作業**:

| 作業 | 所要時間 |
|------|----------|
| Clerkアカウント作成・設定 | 5-10分 |
| 環境変数の追加 | 1分 |
| データマイグレーション | 5分 |
| デプロイ | 1-2分 |
| 動作確認 | 5分 |
| **合計** | **15-25分** |

**ダウンタイムの最小化**:
- メンテナンス時間を事前に設定
- 深夜などの低トラフィック時に実施
- ロールバック計画を用意

**対応難易度**: 低（計画的に実施）

---

## 📊 総合的な懸念度評価

| 懸念項目 | 深刻度 | 対応難易度 | 備考 |
|---------|--------|-----------|------|
| 既存データの移行 | 🔴 高 | 中 | マイグレーションスクリプト必要 |
| 開発環境のズレ | 🟡 中 | 低 | 開発用Clerkアプリ作成で解決 |
| コスト | 🟢 低 | - | 個人利用なら無料 |
| 認証フロー変更 | 🟡 中 | 低 | セッション設定で軽減 |
| 複雑性の増加 | 🟡 中 | 低 | メリットの方が大きい |
| Vercel保護との関係 | 🟢 低 | 低 | 保護を無効化すれば解決 |
| ダウンタイム | 🟡 中 | 低 | 計画的に実施 |

---

## 🎯 推奨される実施プラン

### フェーズ0: 意思決定（今ここ）

**確認事項**:

1. **現在の本番データは保持したいですか？**
   - [ ] はい → マイグレーションスクリプトが必要
   - [ ] いいえ → クリーンスタートで簡単

2. **複数人で使う予定はありますか？**
   - [ ] はい → Clerk認証は必須
   - [ ] いいえ（個人利用のみ） → 簡易的なパスワード保護でも十分かも

3. **いつ実施したいですか？**
   - [ ] 今すぐ → 一緒に進めます
   - [ ] 計画的に（日時指定） → 詳細な手順書を作成します

---

### フェーズ1: 準備（修正なし）

**所要時間**: 30分

1. **Clerkアカウント作成**
   - https://clerk.com でサインアップ
   - GitHubアカウントでログイン可能

2. **開発用アプリ作成**
   - Application Name: "Accounting Software (Development)"
   - Environment: Development

3. **本番用アプリ作成**
   - Application Name: "Accounting Software (Production)"
   - Environment: Production

4. **APIキーの取得**
   - Dashboard → API Keys
   - `CLERK_SECRET_KEY` をコピー
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` をコピー

5. **マイグレーション計画の確認**
   - 実施日時を決定
   - バックアップ計画を確認

---

### フェーズ2: ローカルで実装・テスト

**所要時間**: 1-2時間

#### 2-1. ローカル環境でClerk設定

```bash
# .env.local に追加
CLERK_SECRET_KEY=sk_test_xxxxx
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx
```

#### 2-2. マイグレーションスクリプト作成

```typescript
// scripts/migrate-demo-user-to-clerk.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const newClerkUserId = process.argv[2]; // コマンドライン引数で受け取る

  if (!newClerkUserId) {
    throw new Error('Usage: npx tsx scripts/migrate-demo-user-to-clerk.ts <clerk_user_id>');
  }

  console.log(`Migrating demo-user to ${newClerkUserId}...`);

  // demo-user を新しいClerk IDに更新
  const result = await prisma.userProfile.updateMany({
    where: { clerkUserId: 'demo-user' },
    data: { clerkUserId: newClerkUserId }
  });

  console.log(`✓ Updated ${result.count} user profiles`);
  console.log('Migration completed successfully!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

#### 2-3. ローカルDBでテスト

```bash
# ローカルで新しいユーザーとしてログイン
# Clerk IDを確認（例: user_2abc123...）

# マイグレーション実行（ローカルDB）
npx tsx scripts/migrate-demo-user-to-clerk.ts user_2abc123...

# 動作確認
npm run dev
# ログインして、既存データが表示されることを確認
```

---

### フェーズ3: 本番適用

**所要時間**: 30分（メンテナンス時間含む）

#### 3-1. 事前準備

```bash
# 本番データのバックアップ
vercel env pull .env.production
DATABASE_URL="<production_url>" npx tsx -e "
  import { PrismaClient } from '@prisma/client';
  const prisma = new PrismaClient();
  // 全データをエクスポート（既存のエクスポート機能を使用）
"
```

#### 3-2. Vercelに環境変数を追加

```bash
# Vercelダッシュボードで：
# Project Settings → Environment Variables → Add
#
# CLERK_SECRET_KEY=sk_live_xxxxx (Production)
# NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx (Production)
```

#### 3-3. デプロイ

```bash
git commit -m "feat: Add Clerk authentication"
git push
vercel --prod
```

#### 3-4. 本番環境でログインしてClerk IDを確認

```bash
# ブラウザで本番環境にアクセス
# Clerkのログイン画面が表示される
# 新規サインアップまたはログイン
# ブラウザの開発者ツールでClerk IDを確認
```

#### 3-5. データマイグレーション実行

```bash
# 本番データベースに対してマイグレーション実行
DATABASE_URL="<production_url>" npx tsx scripts/migrate-demo-user-to-clerk.ts <your_clerk_id>
```

#### 3-6. Vercelデプロイメント保護を無効化

```
Vercelダッシュボード：
Project Settings → Deployment Protection → Disable
```

#### 3-7. 動作確認

- [ ] ログインできる
- [ ] 既存の事業が表示される
- [ ] ダッシュボードのデータが正しい
- [ ] 削除済み事業が表示される
- [ ] 復元機能が動作する
- [ ] エクスポート/インポートが動作する

---

## 🔄 ロールバック計画

万が一問題が発生した場合：

### オプション1: 環境変数を削除

```bash
# Vercelダッシュボードで環境変数を削除
CLERK_SECRET_KEY → 削除
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY → 削除

# 再デプロイ
vercel --prod
```

これで `demo-user` モードに戻る（ただし、データマイグレーション後は clerkUserId が変わっているため注意）

### オプション2: データベースをロールバック

```bash
# バックアップから復元
DATABASE_URL="<production_url>" psql < backup.sql
```

---

## 📝 チェックリスト

### 準備段階
- [ ] Clerkアカウント作成
- [ ] 開発用Clerkアプリ作成
- [ ] 本番用Clerkアプリ作成
- [ ] APIキー取得
- [ ] 実施日時決定
- [ ] バックアップ計画確認

### 開発・テスト段階
- [ ] ローカル環境でClerk設定
- [ ] マイグレーションスクリプト作成
- [ ] ローカルDBでテスト
- [ ] 動作確認完了

### 本番適用段階
- [ ] 本番データバックアップ
- [ ] Vercel環境変数追加
- [ ] デプロイ実行
- [ ] Clerk IDの確認
- [ ] データマイグレーション実行
- [ ] Vercelデプロイメント保護無効化
- [ ] 動作確認完了

---

## 💡 代替案：簡易的なパスワード保護

もしClerk認証が大げさだと感じる場合、以下の代替案もあります：

### オプション: Vercel パスワード保護

**手順**:
1. Vercel Dashboard → Project Settings → Deployment Protection
2. Password Protection を有効化
3. パスワードを設定

**メリット**:
- 設定が簡単（5分）
- データマイグレーション不要
- コスト無料

**デメリット**:
- ユーザー管理機能なし
- 1つのパスワードを全員で共有
- セキュリティは低い

**推奨度**: 個人利用のみなら十分、複数人利用ならClerk推奨

---

## 📚 参考リンク

- [Clerk公式ドキュメント](https://clerk.com/docs)
- [Clerk + Next.js クイックスタート](https://clerk.com/docs/quickstarts/nextjs)
- [Vercel Deployment Protection](https://vercel.com/docs/security/deployment-protection)
- [Prismaマイグレーション](https://www.prisma.io/docs/concepts/components/prisma-migrate)

---

## 🤔 次のステップ

このドキュメントを読んだ後、以下を決定してください：

1. **実施するか？**
   - はい → フェーズ1から開始
   - いいえ → 代替案を検討

2. **データを保持するか？**
   - はい → マイグレーションスクリプト使用
   - いいえ → クリーンスタート

3. **いつ実施するか？**
   - 具体的な日時を決定

決定後、実装を開始します。
