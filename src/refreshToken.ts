import { config } from "./config.js";

/**
 * Refreshes a long-lived Threads access token before it expires.
 * The token must still be valid (not yet expired) and at least 24h old.
 * Run this periodically (e.g. weekly, via cron) to keep the token alive indefinitely.
 */
async function main() {
  const url = new URL("https://graph.threads.net/refresh_access_token");
  url.searchParams.set("grant_type", "th_refresh_token");
  url.searchParams.set("access_token", config.accessToken);

  const response = await fetch(url);
  const json = await response.json();

  if (!response.ok) {
    console.error("Failed to refresh token:", JSON.stringify(json, null, 2));
    process.exit(1);
  }

  console.log("Refreshed access token (valid ~60 more days):");
  console.log(json.access_token);
  console.log("\nUpdate THREADS_ACCESS_TOKEN in your .env file with this value.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
