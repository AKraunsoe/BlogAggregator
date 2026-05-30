import { db } from "..";
import { eq, and, sql } from "drizzle-orm";
import { feed_follows, feeds, users } from "../schema";
import { getUserById } from "./users";

export async function createFeed(url: string, name: string, userId: string) {
  const [result] = await db.insert(feeds).values({ url, name, user_id: userId }).returning();
  return result;
}

export async function getFeeds(){
    const result = await db.select().from(feeds);
    return result;
}

export async function getFeedById(id: string) {
    const [result] = await db.select().from(feeds).where(eq(feeds.id, id));
    return result;
}

export async function getFeedByUrl(url: string) {
    const [result] = await db.select().from(feeds).where(eq(feeds.url, url));
    return result;
}

export async function markFeedFetched(id: string) {
    const [result] = await db.update(feeds).set({ last_fetched_at: new Date() }).where(eq(feeds.id, id)).returning();
    return result;
}

export async function getNextFeedToFetch() {
    const [result] = await db.execute(sql`
        SELECT * FROM ${feeds}
        ORDER BY ${feeds.last_fetched_at} ASC NULLS FIRST
        LIMIT 1
    `);
    return result;
}

export async function createFeedFollow(feedId: string, userId: string) {
    const [feed_follow] = await db.insert(feed_follows).values({ feed_id: feedId, user_id: userId }).returning();
    const feed = await getFeedById(feedId);
    const user = await getUserById(userId);
    const result = [feed_follow, feed.name, user.name];
    
    return result;
}

export async function removeFeedFollow(feedId: string, userId: string) {
    await db.delete(feed_follows).where(and(
        eq(feed_follows.feed_id, feedId),
        eq(feed_follows.user_id, userId))
    );
}

export async function getFeedFollowByUser(userId: string) {
  const result = await db.select()
    .from(feed_follows)
    .innerJoin(feeds, eq(feed_follows.feed_id, feeds.id))
    .innerJoin(users, eq(feed_follows.user_id, users.id))
    .where(eq(feed_follows.user_id, userId));

    return result;
}

