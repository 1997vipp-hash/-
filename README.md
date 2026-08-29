# Threads 自動化ツール (ブラウザ自動操作方式)

Playwright(ヘッドレスブラウザ)でThreadsのWeb版を直接操作し、投稿を自動化するNode.js/TypeScript製ツールです。Meta Developerアカウントやアクセストークンは不要で、Threads(Instagram)のログインだけで使えます。

## 前提条件

- Node.js 20以上
- Threadsアカウント(Instagramアカウントでログインします)

## 重要な注意事項

- これは公式APIではなく、Webサイトの画面操作を自動化する方式です。Threads/Instagramの利用規約上、自動操作が制限される可能性があります。個人利用の範囲で、常識的な頻度(過度に高速・大量な投稿を避ける)で使ってください。
- Threads側のUI変更によって、動作しなくなることがあります(その場合はセレクタの調整が必要です)。
- ログインIDやパスワードはこのツールのコード・設定ファイルには一切保存しません。後述のとおり、初回だけ手動でログインし、そのセッション(Cookie)だけをローカルに保存します。

## セットアップ

```bash
npm install
```

初回のみ、以下でPlaywrightのブラウザ本体を取得します(未取得の場合):

```bash
npx playwright install chromium
```

## 使い方

### 1. ログイン(最初の1回だけ)

```bash
npm run login
```

実際のブラウザウィンドウが開くので、その画面でThreads(Instagram)に普段通りログインしてください(2段階認証があればそこで入力してOKです)。ログインが完了しフィード画面が表示されると、自動的にセッション情報が `auth/storageState.json` に保存され、ブラウザが閉じます。

このファイルにはログイン状態(Cookie)が入っているため、`.gitignore` 済みで、絶対に他人と共有・コミットしないでください。セッションが切れたら(投稿が失敗するようになったら)もう一度 `npm run login` を実行してください。

### 2. 単発投稿

```bash
# テキストのみ
npm run post -- --text "こんにちは、Threads!"

# 画像付き(ローカルファイルパスを指定)
npm run post -- --text "キャプション" --image "./photo.jpg"
```

### 3. 予約投稿キュー

投稿をキューに積んでおき、指定時刻が来たら送信します。

```bash
# 特定時刻に予約(ISO8601、タイムゾーン付き推奨)
npm run queue:add -- --text "朝の投稿" --at "2026-08-28T09:00:00+09:00"

# 30分後に予約
npm run queue:add -- --text "リマインド" --in-minutes 30

# 期限が来たキューを1回だけ処理(cronやタスクスケジューラから呼び出す用)
npm run queue:run
```

キューの状態は `queue/state.json` に保存されます(`.gitignore` 済み)。

### 4. 常駐スケジューラ

5分おき(デフォルト)にキューを確認し、期限が来た投稿を自動publishします。

```bash
npm run schedule
```

間隔を変えたい場合は環境変数 `SCHEDULER_CRON` にcron式を設定してください(例: `SCHEDULER_CRON="* * * * *"` で毎分)。

## 動作の様子を見たい場合

デフォルトではブラウザは裏側(ヘッドレス)で動きます。動作確認したい場合は `.env` に以下を設定すると、実際のブラウザ画面が表示されます。

```
HEADLESS=false
```

`.env.example` をコピーして `.env` を作成してください。

## トラブルシューティング

- **投稿が失敗する / ボタンが見つからないというエラーが出る**: Threads側のUIが更新された可能性があります。`src/browser/postToThreads.ts` 内のセレクタ(`aria-label`やボタン名)を、実際の画面に合わせて調整してください。
- **ログインセッションが切れた**: `npm run login` を再実行してください。
