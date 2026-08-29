import { publishPost } from "./browser/postToThreads.js";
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
      case "--image":
        post.imageUrl = next();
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
  npm run post -- --text "キャプション" --image "./photo.jpg"

事前に一度だけ "npm run login" でログインしておく必要があります。
`);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes("--help")) {
    printUsage();
    return;
  }

  const post = parseArgs(argv);
  if (!post.text && !post.imageUrl) {
    console.error("Must provide at least --text or --image.");
    printUsage();
    process.exit(1);
  }

  console.log("Publishing to Threads...");
  await publishPost(post);
  console.log("Published successfully.");
}

main().catch((err) => {
  console.error("Failed to publish post:", err instanceof Error ? err.message : err);
  process.exit(1);
});
