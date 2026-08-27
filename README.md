# Threads 自動化ツール (Meta Graph API)

Threads公式API (`graph.threads.net`) を使って、テキスト・画像・動画・カルーセル投稿を自動化するNode.js/TypeScript製ツールです。単発投稿、予約投稿キュー、常駐スケジューラの3通りで使えます。

## 前提条件

- Node.js 20以上
- Threadsアカウント(プロアカウント推奨。個人アカウントでも投稿権限は取得可能)
- Meta Developerアカウントとアプリ登録

## セットアップ

### 1. Metaアプリの作成とThreads API有効化

1. https://developers.facebook.com/apps で新規アプリを作成(タイプ: 「その他」→「ビジネス」)
2. アプリのダッシュボードで「製品を追加」→ **Threads API** を追加
3. 「Threads API設定」で以下の権限(スコープ)を有効化
   - `threads_basic`
   - `threads_content_publish`
   - (返信の管理も行う場合は `threads_manage_replies`、インサイト取得は `threads_read_replies` / `threads_manage_insights` も追加)
4. アプリ設定から `App ID` / `App Secret` を控え、`.env` の `META_APP_ID` / `META_APP_SECRET` に設定

### 2. 認可コードの取得とアクセストークン交換

1. 以下のURLをブラウザで開き、Threadsアカウントでログイン・許可する(`{app-id}` と `{redirect-uri}` は自分の値に置換):

   ```
   https://threads.net/oauth/authorize
     ?client_id={app-id}
     &redirect_uri={redirect-uri}
     &scope=threads_basic,threads_content_publish
     &response_type=code
   ```

2. リダイレクト先URLのクエリパラメータ `code` を取得
3. その `code` を使って短命アクセストークンを取得(curlの例):

   ```bash
   curl -X POST "https://graph.threads.net/oauth/access_token" \
     -F "client_id={app-id}" \
     -F "client_secret={app-secret}" \
     -F "grant_type=authorization_code" \
     -F "redirect_uri={redirect-uri}" \
     -F "code={code}"
   ```

4. 取得した短命トークンを長期トークン(60日間有効)に交換:

   ```bash
   npm run token:exchange -- <短命トークン>
   ```

   出力された `access_token` を `.env` の `THREADS_ACCESS_TOKEN` に設定してください。

### 3. Threadsユーザーidの取得

```bash
curl -s "https://graph.threads.net/v1.0/me?fields=id,username&access_token=<THREADS_ACCESS_TOKEN>"
```

返ってきた `id` を `.env` の `THREADS_USER_ID` に設定します。

### 4. インストール

```bash
npm install
cp .env.example .env   # 上記で取得した値を書き込む
```

## 使い方

### 単発投稿

```bash
# テキストのみ
npm run post -- --text "こんにちは、Threads!"

# 画像付き(image_urlは公開アクセス可能なURLである必要があります)
npm run post -- --text "キャプション" --image-url "https://example.com/image.jpg"

# 動画付き
npm run post -- --video-url "https://example.com/video.mp4" --text "キャプション"

# 返信
npm run post -- --text "返信内容" --reply-to <thread_id>
```

### 予約投稿キュー

投稿をキューに積んでおき、指定時刻が来たら送信します。

```bash
# 特定時刻に予約(ISO8601、タイムゾーン付き推奨)
npm run queue:add -- --text "朝の投稿" --at "2026-08-28T09:00:00+09:00"

# 30分後に予約
npm run queue:add -- --text "リマインド" --in-minutes 30

# 期限が来たキューを1回だけ処理(cronやCIから呼び出す用)
npm run queue:run
```

キューの状態は `queue/state.json` に保存されます(`.gitignore` 済み・機密情報ではないが投稿内容が残るためコミットしない想定)。

### 常駐スケジューラ

5分おき(デフォルト)にキューを確認し、期限が来た投稿を自動publishします。

```bash
npm run schedule
```

間隔を変えたい場合は環境変数 `SCHEDULER_CRON` にcron式を設定してください(例: `SCHEDULER_CRON="* * * * *"` で毎分)。

### トークンの更新

長期アクセストークンは60日で失効します。期限切れ前(24時間以上経過後)に更新してください。

```bash
npm run token:refresh
```

出力された新しいトークンを `.env` の `THREADS_ACCESS_TOKEN` に反映します。週次のcronジョブなどで定期実行することを推奨します。

### 投稿上限の確認

Threads APIには24時間あたりの投稿数制限(デフォルト250件)があります。

```bash
npm run limit
```

## 注意事項

- `image_url` / `video_url` はThreads側のサーバーが取得できる公開URLである必要があります(ローカルファイルパスは不可)。
- カルーセル投稿・動画投稿はサーバー側で非同期処理されるため、コンテナ作成後にpublishまで数秒の待機を挟んでいます(`src/threadsClient.ts` の `sleep` 呼び出し)。処理が長引く場合はコンテナのステータスをポーリングする実装への拡張を検討してください。
- `.env` はコミットしないでください(`.gitignore` 済み)。
