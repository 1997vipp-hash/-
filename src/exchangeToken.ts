import { config } from "./config.js";

/**
 * One-time step: exchanges the short-lived access token you get from the
 * OAuth authorization redirect for a long-lived (60 day) token.
 *
 * Usage: npm run token:exchange -- <short_lived_token>
 */
async function main() {
  const shortLivedToken = process.argv[2];
  if (!shortLivedToken) {
    console.error("Usage: npm run token:exchange -- <short_lived_token>");
    process.exit(1);
  }
  if (!config.appSecret) {
    console.error("META_APP_SECRET must be set in .env for token exchange.");
    process.exit(1);
  }

  const url = new URL("https://graph.threads.net/access_token");
  url.searchParams.set("grant_type", "th_exchange_token");
  url.searchParams.set("client_secret", config.appSecret);
  url.searchParams.set("access_token", shortLivedToken);

  const response = await fetch(url);
  const json = await response.json();

  if (!response.ok) {
    console.error("Failed to exchange token:", JSON.stringify(json, null, 2));
    process.exit(1);
  }

  console.log("Long-lived access token (valid ~60 days):");
  console.log(json.access_token);
  console.log("\nSave this value as THREADS_ACCESS_TOKEN in your .env file.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
