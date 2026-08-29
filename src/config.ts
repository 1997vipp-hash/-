import "dotenv/config";
import path from "node:path";

export const config = {
  headless: (process.env.HEADLESS ?? "true").toLowerCase() !== "false",
  storageStatePath: path.resolve(process.env.STORAGE_STATE_PATH ?? "auth/storageState.json"),
};
