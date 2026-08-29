import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { config } from "../config.js";
import type { PostInput } from "../types.js";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Opens the saved session, drives the Threads compose UI, and submits a post.
 * Requires `npm run login` to have been run at least once beforehand.
 */
export async function publishPost(post: PostInput): Promise<void> {
  if (!existsSync(config.storageStatePath)) {
    throw new Error(
      `ログインセッションが見つかりません (${config.storageStatePath})。先に "npm run login" を実行してください。`,
    );
  }
  if (!post.text && !post.imageUrl) {
    throw new Error("Post must include text and/or a local imageUrl (file path).");
  }

  const browser = await chromium.launch({ headless: config.headless });
  const context = await browser.newContext({ storageState: config.storageStatePath });
  const page = await context.newPage();

  try {
    await page.goto("https://www.threads.net/");

    const createButton = page.locator('[aria-label="Create"], [aria-label="New thread"]').first();
    await createButton.waitFor({ timeout: 30_000 });
    await createButton.click();

    const textBox = page.locator('div[role="textbox"]').first();
    await textBox.waitFor({ timeout: 30_000 });

    if (post.text) {
      await textBox.click();
      await textBox.type(post.text, { delay: 15 });
    }

    if (post.imageUrl) {
      const fileInput = page.locator('input[type="file"]').first();
      await fileInput.setInputFiles(post.imageUrl);
      // Give the upload/preview a moment to finish before submitting.
      await sleep(3000);
    }

    const postButton = page.getByRole("button", { name: /^Post$/i }).first();
    await postButton.waitFor({ timeout: 30_000 });
    await postButton.click();

    // Wait for the compose dialog to close, which indicates the post went through.
    await textBox.waitFor({ state: "detached", timeout: 30_000 }).catch(() => {});

    // Refresh the saved session so future runs pick up any renewed cookies.
    await context.storageState({ path: config.storageStatePath });
  } finally {
    await browser.close();
  }
}
