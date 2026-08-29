export interface PostInput {
  text?: string;
  /** Local path to an image file to attach (not a URL). */
  imageUrl?: string;
}

export interface QueuedPost extends PostInput {
  id: string;
  /** ISO 8601 timestamp; the post is published once this time has passed. */
  publishAt: string;
  status: "pending" | "published" | "failed";
  error?: string;
}
