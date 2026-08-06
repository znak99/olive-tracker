# Olive Tracker

Olive Trackerは、Olive Flexible Payのお知らせメールを読み取り、正規化した取引をGoogle Sheetsに保存し、インストール済みのiPhoneアプリへ決済通知を届ける1人用PWAです。本番アプリは<https://olive-tracker.pages.dev/>で利用できます。

## アーキテクチャ

```text
Gmail (vpass.ne.jp)
   |  1分間隔のGASトリガー、時刻カーソル検索
   v
Google Apps Script + Google Sheets
   |  GAS_TOKEN
   v
Cloudflare Pages Functions (/api/*)
   |-- APP_TOKEN認証
   |-- GASプロキシ（GAS URLを非公開化）
   |-- Workers KVへのPush購読保存
   `-- VAPID Web Push送信
   |
   v
Cloudflare Pages上のReact PWA
   |
   v
Apple Push Service -> iOSホーム画面PWA
```

Gmailを読み、Sheetsへ書き込むのはGoogle Apps Scriptだけです。ブラウザーは同一オリジンの`/api/*`だけを呼び出します。Pages Functionsがリクエストを認証し、GASへの読み取りをプロキシし、Web Push通知を送信します。ブラウザー側の通知ポーリングは廃止されましたが、GASによるGmail確認は1分ごとに継続します。

## リポジトリ構成

```text
api/                    Google Apps Scriptソースとマニフェスト
client/src/             React PWAとカスタムService Worker
client/functions/       Cloudflare Pages Functions
client/public/          PWAマニフェストとアイコン
.github/workflows/      claspによるGASデプロイ
```

GitHubの`api/`が正本です。次回の`clasp push`で上書きされるため、Apps Scriptエディターで本番コードを直接編集しないでください。

## 必要条件

- Node.js 20とnpm
- Apps ScriptプロジェクトとスプレッドシートへアクセスできるGoogleアカウント
- そのGoogleアカウントでの`clasp`認証
- このリポジトリに接続されたCloudflare Pagesプロジェクト
- `OLIVE_KV`としてバインドされたWorkers KV名前空間
- Push通知のためにPWAをホーム画面へインストールしたiPhone

想定構成は利用者1人、端末1～2台で、各サービスの無料枠内に収まります。

## 設定

### Cloudflare Pagesビルド変数

| 名前 | 用途 | 形式 |
|---|---|---|
| `VITE_VAPID_PUBLIC_KEY` | ブラウザーのPush購読 | Base64url形式のP-256公開鍵。公開されても問題なし |

`VITE_API_BASE_URL`と`VITE_APP_TOKEN`は作成しないでください。すべての`VITE_*`値はクライアントバンドルへ埋め込まれるため、シークレットではありません。

### Cloudflare Pagesランタイムシークレット

| 名前 | 用途 | 形式 |
|---|---|---|
| `APP_TOKEN` | 利用者が入力するアプリ用パスワード／アクセストークン | この非公開アプリ用の強固な値 |
| `GAS_BASE_URL` | デプロイ済みGAS Webアプリのエンドポイント | `https://script.google.com/macros/s/<deployment-id>/exec` |
| `GAS_TOKEN` | Pages FunctionsからGASへの認証 | 他のトークンとは異なるランダムなシークレット |
| `VAPID_PUBLIC_KEY` | Web Push送信用公開鍵 | `VITE_VAPID_PUBLIC_KEY`と同じ公開鍵 |
| `VAPID_PRIVATE_KEY` | Web Push署名鍵 | 公開鍵と対になるBase64url秘密鍵 |
| `VAPID_SUBJECT` | VAPID連絡先 | `mailto:you@example.com` |
| `PUSH_SEND_TOKEN` | GASからPushエンドポイントへの認証 | `APP_TOKEN`とは異なるランダムなシークレット |

### Cloudflareバインディング

| 種類 | 変数 | 用途 |
|---|---|---|
| Workers KV | `OLIVE_KV` | `sub:*`キーとして購読を保存 |

本番環境に変数、シークレット、KVバインディングを設定します。ビルド変数を変更した場合はPagesの再デプロイが必要です。

### Google Apps Scriptプロパティ

**プロジェクトの設定 -> スクリプト プロパティ**で次を設定します。

| キー | 用途 | 値 |
|---|---|---|
| `GAS_TOKEN` | GAS読み取りの検証 | Cloudflareシークレットと同じ値 |
| `PUSH_ENDPOINT` | 新規取引通知の送信先 | `https://olive-tracker.pages.dev/api/push/send` |
| `PUSH_SEND_TOKEN` | Push送信の認証 | Cloudflareシークレットと同じ値 |
| `last_sync_epoch` | 成功した同期のカーソル | 自動管理。通常は編集しない |

### GitHub Actionsシークレット

| 名前 | 用途 | 値 |
|---|---|---|
| `CLASP_CREDENTIALS` | GASデプロイワークフローの認証 | `clasp login`後の`~/.clasprc.json`ファイル全体のJSON内容 |

`.clasprc.json`、VAPID秘密鍵、ランタイムトークンをコミットしないでください。

## 初期セットアップ

### 1. クライアントのインストールとビルド

```bash
git clone https://github.com/znak99/olive-tracker.git
cd olive-tracker/client
npm ci
npm run build
```

UI開発には`npm run dev`を使用します。Vite単体ではPages Functionsをエミュレートしないため、実際の`/api/*`呼び出しにはCloudflare Pagesランタイムまたはデプロイ済みサイトが必要です。

### 2. VAPID鍵の生成

```bash
cd client
node generate-vapid-keys.cjs
```

公開鍵は`VITE_VAPID_PUBLIC_KEY`と`VAPID_PUBLIC_KEY`の両方へ登録し、秘密鍵は`VAPID_PRIVATE_KEY`だけへ登録します。鍵ペアを交換すると既存購読が無効になるため、その後すべての端末で再購読してください。

### 3. Cloudflare Pagesの設定

GitHubリポジトリを接続し、次のビルド設定を使用します。

| 設定 | 値 |
|---|---|
| 本番ブランチ | `main` |
| ルートディレクトリ | `client` |
| ビルドコマンド | `npm run build` |
| ビルド出力ディレクトリ | `dist` |

上記のランタイムシークレットとビルド変数を作成し、KV名前空間を作成して`OLIVE_KV`としてバインドします。その名前空間に`sub:*`キーが作成されれば、Push購読は正常です。

### 4. claspによるGoogle Apps Script接続

先にNode.jsをインストールし、対話形式で認証します。

```bash
cd api
npx @google/clasp login
```

CIを有効にする前に、一度だけドリフトを確認します。

```bash
npx @google/clasp pull
git status
git diff
```

内容差分がない場合だけ続行します。それ以降はGitHubを正本とします。手動でソースをアップロードする必要がある場合は次を実行します。

```bash
cd api
npx @google/clasp push --force
```

通常のGASソースアップロードは、`api/**`を変更するコミットが`main`へ入った際にGitHub Actionsが実行します。

### 5. GAS Webアプリのデプロイ更新

`clasp push`はソースファイルを更新しますが、既存Webアプリの新バージョンは公開しません。Apps Scriptで次を実行します。

1. **デプロイ -> デプロイを管理**を開きます。
2. 既存のWebアプリデプロイを編集します。
3. **新バージョン**を選択してデプロイします。
4. 既存のデプロイIDと`/exec` URLを維持します。
5. そのURLをCloudflareの`GAS_BASE_URL`へ登録します。

`clasp deploy`は別デプロイを作成し、`GAS_BASE_URL`の変更が必要になる場合があるため、通常は実行しないでください。

### 6. GAS権限の承認とトリガー作成

Apps Scriptエディターで`setupTrigger()`を一度実行し、Gmail、Sheets、外部リクエストへのアクセスを承認します。プロジェクトトリガーが次の2つだけであることを確認します。

- `autoSync`: 1分ごと
- `dailyMaintenance`: 毎日JST 04:00頃

続けて`runAllTests()`を実行し、すべてのテストが成功することを確認します。

## API

PWAは次の同一オリジンルートを使用します。

| メソッド | ルート | 認証 | 用途 |
|---|---|---|---|
| `GET` | `/api/summary` | `X-Olive-Token` | 当月サマリー |
| `GET` | `/api/transactions?month=yyyyMM` | `X-Olive-Token` | 指定月の取引 |
| `GET` | `/api/monthly` | `X-Olive-Token` | 月別合計 |
| `POST` | `/api/push/subscribe` | `X-Olive-Token` | Push購読を保存 |
| `POST` | `/api/push/unsubscribe` | `X-Olive-Token` | Push購読を削除 |
| `POST` | `/api/push/send` | `X-Olive-Push-Token` | GASから通知を送信 |

GAS Webアプリも`GAS_TOKEN`を検証し、トークンなしで直接呼び出すと認証失敗を返します。

## 開発時の確認

```bash
cd client
npm run build
```

GAS変更のデプロイ後、Apps Scriptエディターで`runAllTests()`を実行します。シェル履歴にシークレットを残さず、次のように本番APIを確認できます。

```bash
read -rsp 'APP_TOKEN: ' OLIVE_APP_TOKEN
echo
curl -i -H "X-Olive-Token: $OLIVE_APP_TOKEN" \
  https://olive-tracker.pages.dev/api/summary
unset OLIVE_APP_TOKEN
```

`X-Olive-Token`なしのリクエストはHTTP 401でなければなりません。

## デプロイ

1. Phaseまたはコンポーネントに対応する接頭辞で変更をコミットします。
2. `main`へPushします。
3. Cloudflare PagesがクライアントとFunctionsの変更を自動でビルド、デプロイします。
4. `api/**`が変更された場合、**Deploy GAS** GitHub Actionが`clasp push --force`を実行します。
5. GAS Web APIソースが変更された場合は、上記手順で既存Webアプリデプロイを新バージョンへ更新します。
6. 公開エンドポイントを確認してから、インストール済みPWAで対象機能をテストします。

## iPhoneへのインストールとPush通知

iOS Pushにはホーム画面へインストールしたPWAが必須です。通常のSafariまたはChromeタブでは代用できません。

1. Safariで<https://olive-tracker.pages.dev/>を開きます。
2. **共有 -> ホーム画面に追加**を選択します。
3. ホーム画面のアイコンからOlive Trackerを起動します。
4. `APP_TOKEN`の値をアクセス用パスワードとして入力します。値はそのアプリのローカルストレージへ保存されます。
5. **通知をオンにする**をタップし、iOSの権限ダイアログを許可します。
6. `OLIVE_KV`に`sub:*`キーが作成されたことを確認します。

権限リクエストは必ずボタン操作から開始する必要があります。通常のブラウザータブで開くとインストール案内が表示されます。更新したアイコンがキャッシュに残る場合は、ホーム画面アプリを削除して追加し直してください。

## 運用とトラブルシューティング

- **GAS実行:** Apps Scriptの実行ページでトリガー結果と権限エラーを確認します。
- **アプリケーションログ:** スプレッドシートの`log`シートにSEARCH、PARSE、WRITE、PUSH_SENT、ERROR、完了イベントが記録されます。
- **Pushが届かない:** ホーム画面アプリの通知権限、KVの`sub:*`キー、GASの`PUSH_ENDPOINT`、両側の`PUSH_SEND_TOKEN`が一致しているか確認します。
- **API 401:** 現在の`APP_TOKEN`を再入力します。拒否されたトークンはローカルストレージから自動的に削除されます。
- **GAS 404または古い応答:** 既存Webアプリデプロイを新バージョンへ更新し、`GAS_BASE_URL`を確認します。
- **VAPID交換:** 3つのVAPID変数をすべて更新してPagesを再デプロイし、全端末で再購読します。

`APP_TOKEN`、`GAS_TOKEN`、`PUSH_SEND_TOKEN`は必ず異なる3つの値にしてください。GAS Webアプリはネットワーク上の匿名アクセスを許可しますが、アプリケーション層のトークン検証とPagesゲートウェイが未認証のデータ読み取りを防ぎます。
