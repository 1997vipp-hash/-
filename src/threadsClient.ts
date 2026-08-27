import { config } from "./config.js";
import type { PostInput, ThreadsErrorResponse } from "./types.js";

const API_BASE = "https://graph.threads.net/v1.0";

class ThreadsApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly body: unknown) {
    super(message);
    this.name = "ThreadsApiError";
  }
}

async function request<T>(
  path: string,
  params: Record<string, string | undefined>,
  method: "GET" | "POST" = "GET",
): Promise<T> {
  const url = new URL(`${API_BASE}${path}`);
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, value);
  }

  if (method === "GET") {
    url.search = search.toString();
  }

  const response = await fetch(url, {
    method,
    headers: method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : undefined,
    body: method === "POST" ? search : undefined,
  });

  const json = (await response.json()) as T & ThreadsErrorResponse;
  if (!response.ok || json.error) {
    const message = json.error?.message ?? `Threads API request failed with status ${response.status}`;
    throw new ThreadsApiError(message, response.status, json);
  }
  return json;
}

interface CreateContainerResponse {
  id: string;
}

interface PublishResponse {
  id: string;
}

interface PublishingLimitResponse {
  data: Array<{
    quota_usage: number;
    config: { quota_total: number; quota_duration: number };
  }>;
}

/**
 * Creates a single (non-carousel) media container: TEXT, IMAGE, or VIDEO.
 */
async function createMediaContainer(params: {
  mediaType: "TEXT" | "IMAGE" | "VIDEO";
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  isCarouselItem?: boolean;
  replyToId?: string;
}): Promise<string> {
  const { id } = await request<CreateContainerResponse>(
    `/${config.threadsUserId}/threads`,
    {
      media_type: params.mediaType,
      text: params.text,
      image_url: params.imageUrl,
      video_url: params.videoUrl,
      is_carousel_item: params.isCarouselItem ? "true" : undefined,
      reply_to_id: params.replyToId,
      access_token: config.accessToken,
    },
    "POST",
  );
  return id;
}

async function createCarouselContainer(itemContainerIds: string[], text?: string): Promise<string> {
  const { id } = await request<CreateContainerResponse>(
    `/${config.threadsUserId}/threads`,
    {
      media_type: "CAROUSEL",
      children: itemContainerIds.join(","),
      text,
      access_token: config.accessToken,
    },
    "POST",
  );
  return id;
}

async function publishContainer(creationId: string): Promise<string> {
  const { id } = await request<PublishResponse>(
    `/${config.threadsUserId}/threads_publish`,
    {
      creation_id: creationId,
      access_token: config.accessToken,
    },
    "POST",
  );
  return id;
}

/** Threads containers need a short delay after creation before they can be published. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates the appropriate container(s) for a post and publishes it.
 * Returns the published Threads media id.
 */
export async function publishPost(post: PostInput): Promise<string> {
  const hasCarousel = post.carouselItems && post.carouselItems.length > 0;

  let creationId: string;

  if (hasCarousel) {
    const primaryItem = post.imageUrl
      ? { imageUrl: post.imageUrl }
      : post.videoUrl
      ? { videoUrl: post.videoUrl }
      : undefined;
    const items = [...(primaryItem ? [primaryItem] : []), ...(post.carouselItems ?? [])];

    const itemIds: string[] = [];
    for (const item of items) {
      const mediaType = item.videoUrl ? "VIDEO" : "IMAGE";
      const itemId = await createMediaContainer({
        mediaType,
        imageUrl: item.imageUrl,
        videoUrl: item.videoUrl,
        isCarouselItem: true,
      });
      itemIds.push(itemId);
    }
    await sleep(2000);
    creationId = await createCarouselContainer(itemIds, post.text);
  } else if (post.videoUrl) {
    creationId = await createMediaContainer({
      mediaType: "VIDEO",
      videoUrl: post.videoUrl,
      text: post.text,
      replyToId: post.replyToId,
    });
  } else if (post.imageUrl) {
    creationId = await createMediaContainer({
      mediaType: "IMAGE",
      imageUrl: post.imageUrl,
      text: post.text,
      replyToId: post.replyToId,
    });
  } else {
    if (!post.text) {
      throw new Error("Post must include text, imageUrl, videoUrl, or carouselItems.");
    }
    creationId = await createMediaContainer({
      mediaType: "TEXT",
      text: post.text,
      replyToId: post.replyToId,
    });
  }

  // Video/carousel containers process asynchronously server-side; give it a moment before publishing.
  await sleep(post.videoUrl || hasCarousel ? 5000 : 1000);

  return publishContainer(creationId);
}

/** Reports current usage against the rolling 24h publishing quota (default 250 posts/day). */
export async function getPublishingLimit(): Promise<PublishingLimitResponse["data"][number]> {
  const res = await request<PublishingLimitResponse>(`/${config.threadsUserId}/threads_publishing_limit`, {
    fields: "quota_usage,config",
    access_token: config.accessToken,
  });
  return res.data[0];
}

export { ThreadsApiError };
