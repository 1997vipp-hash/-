import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { QueuedPost } from "./types.js";

const QUEUE_DIR = path.resolve("queue");
const QUEUE_FILE = path.join(QUEUE_DIR, "state.json");

async function ensureFile(): Promise<void> {
  await mkdir(QUEUE_DIR, { recursive: true });
  try {
    await readFile(QUEUE_FILE, "utf-8");
  } catch {
    await writeFile(QUEUE_FILE, "[]", "utf-8");
  }
}

export async function loadQueue(): Promise<QueuedPost[]> {
  await ensureFile();
  const raw = await readFile(QUEUE_FILE, "utf-8");
  return JSON.parse(raw) as QueuedPost[];
}

export async function saveQueue(queue: QueuedPost[]): Promise<void> {
  await ensureFile();
  await writeFile(QUEUE_FILE, JSON.stringify(queue, null, 2), "utf-8");
}

export async function addToQueue(entry: Omit<QueuedPost, "id" | "status">): Promise<QueuedPost> {
  const queue = await loadQueue();
  const post: QueuedPost = { ...entry, id: randomUUID(), status: "pending" };
  queue.push(post);
  await saveQueue(queue);
  return post;
}

export function isDue(post: QueuedPost, now: Date = new Date()): boolean {
  return post.status === "pending" && new Date(post.publishAt).getTime() <= now.getTime();
}
