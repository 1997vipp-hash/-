import { publishPost } from "./threadsClient.js";
import type { PostInput } from "./types.js";

function parseArgs(argv: string[]): PostInput {
  const post: PostInput = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => argv[++i];
    switch (arg) {
      case "--text":
        post.text = next();
        break;
      case "--image-url":
        post.imageUrl = next();
        break;
      case "--video-url":
        post.videoUrl = next();
        break;
      case "--reply-to":
        post.replyToId = next();
        break;
      default:
        console.error(`Unknown argument: ${arg}`);
        process.exit(1);
    }
  }
  return post;
}

function printUsage() {
  console.log(`Usage:
  npm run post -- --text "投稿内容"
  npm run post -- --text "キャプション" --image-url "https://example.com/image.jpg"
  npm run post -- --video-url "https://example.com/video.mp4" --text "キャプション"
  npm run post -- --text "返信" --reply-to <thread_id>
`);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes("--help")) {
    printUsage();
    return;
  }

  const post = parseArgs(argv);
  if (!post.text && !post.imageUrl && !post.videoUrl) {
    console.error("Must provide at least --text, --image-url, or --video-url.");
    printUsage();
    process.exit(1);
  }

  console.log("Publishing to Threads...");
  const threadId = await publishPost(post);
  console.log(`Published successfully. Thread id: ${threadId}`);
}

main().catch((err) => {
  console.error("Failed to publish post:", err instanceof Error ? err.message : err);
  process.exit(1);
});
