import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { config } from "../config.js";

/**
 * Opens a real, visible browser window against threads.net and waits for you
 * to log in by hand (including any 2FA/passkey/captcha step). Once logged in,
 * the session cookies are saved to disk so future runs (post/queue/schedule)
 * can reuse them without a password ever touching this codebase.
 */
async function main() {
  await mkdir(path.dirname(config.storageStatePath), { recursive: true });

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto("https://www.threads.net/login");

  console.log("ブラウザが開きました。表示された画面でThreads(Instagram)にログインしてください。");
  console.log("ログインが完了してタイムライン(フィード)が表示されるまで、このまま待機します...");

  // Consider login successful once the main feed/compose UI is reachable.
  await page.waitForURL(/threads\.net\/($|home)/, { timeout: 5 * 60 * 1000 }).catch(() => {
    // Some accounts land on a slightly different path; fall back to a generic readiness check below.
  });
  await page
    .locator('[aria-label="Create"], [aria-label="New thread"], div[role="textbox"]')
    .first()
    .waitFor({ timeout: 5 * 60 * 1000 });

  await context.storageState({ path: config.storageStatePath });
  console.log(`ログインセッションを保存しました: ${config.storageStatePath}`);
  console.log("以後は npm run post などで自動投稿できます。");

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
