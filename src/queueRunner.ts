import { isDue, loadQueue, saveQueue } from "./queueStore.js";
import { publishPost } from "./threadsClient.js";

/**
 * Scans the queue once for due posts, publishes them, and updates their status.
 * Safe to run repeatedly (e.g. from a cron scheduler or CI job) since already
 * published/failed posts are skipped.
 */
export async function runDuePosts(): Promise<void> {
  const queue = await loadQueue();
  const due = queue.filter((p) => isDue(p));

  if (due.length === 0) {
    console.log("No due posts.");
    return;
  }

  for (const post of due) {
    try {
      console.log(`Publishing queued post ${post.id}...`);
      const threadId = await publishPost(post);
      post.status = "published";
      post.publishedThreadId = threadId;
      console.log(`  -> published as thread ${threadId}`);
    } catch (err) {
      post.status = "failed";
      post.error = err instanceof Error ? err.message : String(err);
      console.error(`  -> failed: ${post.error}`);
    }
    // Persist after each post so a crash mid-run doesn't reprocess already-published posts.
    await saveQueue(queue);
  }
}

const isMain = process.argv[1]?.endsWith("queueRunner.js");
if (isMain) {
  runDuePosts().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
