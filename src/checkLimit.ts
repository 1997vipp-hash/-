import { getPublishingLimit } from "./threadsClient.js";

async function main() {
  const limit = await getPublishingLimit();
  const { quota_usage, config: quotaConfig } = limit;
  console.log(
    `Published ${quota_usage} / ${quotaConfig.quota_total} posts in the last ${
      quotaConfig.quota_duration / 3600
    }h window.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
