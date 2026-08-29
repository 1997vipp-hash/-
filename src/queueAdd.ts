import { addToQueue } from "./queueStore.js";
import type { PostInput } from "./types.js";

function parseArgs(argv: string[]): { post: PostInput; publishAt: string } {
  const post: PostInput = {};
  let publishAt: string | undefined;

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
      case "--at":
        publishAt = next();
        break;
      case "--in-minutes":
        publishAt = new Date(Date.now() + Number(next()) * 60_000).toISOString();
        break;
      default:
        console.error(`Unknown argument: ${arg}`);
        process.exit(1);
    }
  }

  if (!publishAt) {
    console.error("Must provide --at <ISO8601 timestamp> or --in-minutes <n>.");
    process.exit(1);
  }

  return { post, publishAt };
}

function printUsage() {
  console.log(`Usage:
  npm run queue:add -- --text "投稿内容" --at "2026-08-28T09:00:00+09:00"
  npm run queue:add -- --text "キャプション" --image "./photo.jpg" --in-minutes 30
`);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes("--help")) {
    printUsage();
    return;
  }

  const { post, publishAt } = parseArgs(argv);
  if (!post.text && !post.imageUrl) {
    console.error("Must provide at least --text or --image.");
    process.exit(1);
  }

  const queued = await addToQueue({ ...post, publishAt });
  console.log(`Queued post ${queued.id} for ${queued.publishAt}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
