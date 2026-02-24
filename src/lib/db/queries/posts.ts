import { desc, eq } from "drizzle-orm";
import { db } from "../index.js";
import { feedFollows, feeds, posts } from "../schema.js";

export async function createPost(data: {
  feedId: string;
  title?: string | null;
  url: string;
  description?: string | null;
  publishedAt?: Date | null;
}) {
 
  const [result] = await db
    .insert(posts)
    .values({
      feedId: data.feedId,
      title: data.title ?? null,
      url: data.url,
      description: data.description ?? null,
      publishedAt: data.publishedAt ?? null,
    })
    .onConflictDoNothing({ target: posts.url })
    .returning();

  return result;
}

export async function getPostsForUser(userId: string, limit: number) {
  return await db
    .select({
      title: posts.title,
      url: posts.url,
      publishedAt: posts.publishedAt,
      feedName: feeds.name,
    })
    .from(posts)
    .innerJoin(feeds, eq(posts.feedId, feeds.id))
    .innerJoin(feedFollows, eq(feedFollows.feedId, feeds.id))
    .where(eq(feedFollows.userId, userId))
    .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
    .limit(limit);
}
