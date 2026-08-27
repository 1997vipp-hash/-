import cron from "node-cron";
import { runDuePosts } from "./queueRunner.js";

const CRON_EXPRESSION = process.env.SCHEDULER_CRON ?? "*/5 * * * *"; // every 5 minutes by default

console.log(`Starting Threads scheduler. Checking queue on schedule: ${CRON_EXPRESSION}`);

cron.schedule(CRON_EXPRESSION, () => {
  runDuePosts().catch((err) => console.error("Scheduler run failed:", err));
});

// Run once immediately on startup too.
runDuePosts().catch((err) => console.error("Initial scheduler run failed:", err));
