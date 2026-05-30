import { db } from "..";
import { eq, and, sql, desc } from "drizzle-orm";
import { feed_follows, feeds, posts } from "../schema";

export async function createPost(title: string, url: string, description: string, publishedAt: Date, feedId: string) {
    const [result] = await db.insert(posts).values({ title, url, description, published_at: publishedAt, feed_id: feedId }).returning();
    return result;
}

export async function getPostsForUser(userId: string) {
    const result = await db.select()
        .from(posts)
        .innerJoin(feeds, eq(posts.feed_id, feeds.id))
        .innerJoin(feed_follows, and(
            eq(feed_follows.feed_id, feeds.id),
            eq(feed_follows.user_id, userId)
        ))
        .orderBy(desc(posts.published_at));

    //console.log(`posts: ${JSON.stringify(result[0])}`);
    return result;
}