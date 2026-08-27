export type ThreadsMediaType = "TEXT" | "IMAGE" | "VIDEO" | "CAROUSEL";

export interface PostInput {
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  /** Additional image/video URLs to attach as a carousel alongside imageUrl/videoUrl. */
  carouselItems?: Array<{ imageUrl?: string; videoUrl?: string }>;
  replyToId?: string;
}

export interface QueuedPost extends PostInput {
  id: string;
  /** ISO 8601 timestamp; the post is published once this time has passed. */
  publishAt: string;
  status: "pending" | "published" | "failed";
  publishedThreadId?: string;
  error?: string;
}

export interface ThreadsErrorResponse {
  error?: {
    message: string;
    type?: string;
    code?: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
}
