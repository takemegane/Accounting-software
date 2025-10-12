# 招待機能の使い方

## 概要

マルチテナント機能により、複数のユーザーが同じ事業にアクセスできます。招待機能を使って新しいメンバーを事業に追加できます。

## デモモードでの使い方

現在、アプリはデモモード（Clerk認証なし）で動作しています。実際のメール送信は行われないため、招待URLを手動で共有する必要があります。

### 1. 招待の作成

1. **設定ページに移動**: http://localhost:3000/settings
2. **「チーム」タブをクリック**
3. **招待フォームに入力**:
   - メールアドレス: 招待する相手のメールアドレス（デモモードでは識別用のみ）
   - ロール: member（メンバー）/ admin（管理者）/ owner（オーナー）
4. **「招待」ボタンをクリック**

### 2. 招待URLの確認

招待を作成すると、青い背景の**招待URL表示エリア**が表示されます：

```
招待URLが生成されました
このURLを招待する相手に送信してください。デモモードではメールは送信されません。

http://localhost:3000/accept-invitation?token=xxxxx...

[URLをコピー]
```

**「URLをコピー」ボタン**をクリックすると、クリップボードにURLがコピーされます。

### 3. 招待URLの共有方法

デモモードでは以下の方法でURLを共有できます：

#### 方法A: コマンドラインで自動的に招待を受け入れる（推奨）

**最も簡単な方法**です。最新の招待を自動的に別のユーザー（demo-user-2, demo-user-3など）として受け入れます：

```bash
npx tsx scripts/demo-accept-invitation.ts
```

実行すると：
1. 最新の保留中招待を自動検索
2. 新しいテストユーザーを作成（demo-user-2, demo-user-3など）
3. そのユーザーとして招待を受け入れ
4. 事業メンバー一覧を表示

出力例：
```
🎭 Demo Mode: Accept Latest Invitation

1️⃣ Finding latest pending invitation...
✅ Found invitation:
   Email: user@example.com
   Business: 元気マネジメント
   Role: member

2️⃣ Creating new test user...
✅ Created user: demo-user-2

3️⃣ Accepting invitation...
✅ Invitation accepted!
   demo-user-2 is now a member of 元気マネジメント

4️⃣ Current business members:
   1. demo-user (owner)
   2. demo-user-2 (member)

🎉 Success! The invitation has been accepted.
```

#### 方法B: 特定のトークンとユーザーで招待を受け入れる

招待トークンとユーザーIDを指定して招待を受け入れます：

```bash
npx tsx scripts/accept-invitation-as-user.ts <token> <userId>
```

例：
```bash
# 招待一覧を確認
npx tsx scripts/list-invitations.ts

# 特定の招待を demo-user-2 として受け入れ
npx tsx scripts/accept-invitation-as-user.ts abc123def456... demo-user-2
```

⚠️ **注意**: ブラウザでは依然として "demo-user" としてログインしているため、ブラウザ上で招待URLを開いても「すでにこの事業のメンバーです」と表示されます。別のユーザーとしてテストするには、上記のコマンドラインツールを使用してください。

#### 方法C: コマンドラインで招待を確認

作成した招待URLを一覧表示するスクリプト：

\`\`\`bash
npx tsx scripts/list-invitations.ts
\`\`\`

出力例：
\`\`\`
📧 Pending Invitations

1. user@example.com
   Business: 元気マネジメント
   Role: member
   Expires: 10/19/2025, 6:25:12 PM
   URL: http://localhost:3000/accept-invitation?token=xxxxx...

Total: 1 invitation(s)
\`\`\`

### 4. 招待の承認

招待を受け取った人は以下の手順で事業に参加します：

1. 招待URLをブラウザで開く
2. **「招待を受け入れる」ボタン**をクリック
3. 承認が成功すると、自動的にダッシュボードにリダイレクトされます

### 5. 招待の管理

設定ページの「チーム」タブには2つのサブタブがあります：

#### メンバータブ
- 現在の事業メンバーを一覧表示
- ロール（owner/admin/member）を確認
- オーナー以外のメンバーを削除可能

#### 招待タブ
- 送信済み招待を一覧表示
- ステータス: 保留中 / 承認済み / 無効
- 有効期限: 招待作成から7日間
- 保留中の招待を「無効化」ボタンで取り消し可能

## 招待の有効期限

- 招待URLは作成から**7日間**有効
- 期限切れの招待は自動的に無効になります
- 期限切れ後は新しい招待を作成する必要があります

## ロールと権限

- **owner（オーナー）**: 全ての操作が可能。削除できません。
- **admin（管理者）**: ほぼ全ての操作が可能
- **member（メンバー）**: 基本的な操作のみ可能

## 本番環境での使い方

本番環境でClerk認証を有効にすると：

1. 各ユーザーが個別のアカウントでログイン
2. 招待URLにアクセス時、自動的にログイン状態のユーザーが招待を承認
3. メール送信機能を追加することで、自動的に招待メールを送信可能

## トラブルシューティング

### 招待URLが表示されない

- ブラウザの開発者ツール（F12）→ Networkタブを確認
- `/api/invitations/create` のレスポンスに `invitationUrl` が含まれているか確認

### 招待の承認が失敗する

- 招待URLが正しいか確認（トークン全体がコピーされているか）
- 有効期限が切れていないか確認
- コンソールログでエラーメッセージを確認

### データベースから直接確認

\`\`\`bash
# 招待一覧を表示
npx tsx scripts/list-invitations.ts

# データベースを直接確認
npx prisma studio
\`\`\`

## 関連スクリプト

- `scripts/demo-accept-invitation.ts`: **最新の招待を自動的に受け入れる（推奨）**
- `scripts/accept-invitation-as-user.ts`: 特定の招待を指定ユーザーとして受け入れる
- `scripts/list-invitations.ts`: 保留中の招待URLを一覧表示
- `scripts/test-invitation.ts`: 招待機能の自動テスト

## API エンドポイント

- `POST /api/invitations/create`: 招待を作成
- `POST /api/invitations/accept`: 招待を承認
- `GET /api/invitations/list`: 招待一覧を取得
- `POST /api/invitations/[id]/revoke`: 招待を無効化
- `GET /api/members/list`: メンバー一覧を取得
- `DELETE /api/members/[id]`: メンバーを削除
